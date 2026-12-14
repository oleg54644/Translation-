import { findByStoreName } from "@vendetta/metro"
import { FluxDispatcher } from "@vendetta/metro/common"
import { logger } from "@vendetta"
import { settings } from ".."
import { DeepL, GTranslate } from "../api"

const inFlight = new Set<string>()
const translated = new Map<string, string>()

const MessageStore = findByStoreName("MessageStore")
const ChannelStore = findByStoreName("ChannelStore")
const UserStore = findByStoreName("UserStore")

const getCurrentUserId = () => {
    try {
        return UserStore?.getCurrentUser?.()?.id
    } catch {
        return undefined
    }
}

const translateText = async (text: string): Promise<string> => {
    const target = settings.target_lang ?? "ru"

    switch (settings.translator) {
        case 0:
            return (await DeepL.translate(text, undefined, target)).text
        case 1:
        default:
            return (await GTranslate.translate(text, undefined, target)).text
    }
}

// Оформление перевода отдельным Discord Blockquote
const formatTranslation = (text: string): string => {
    const language = (
        settings.target_lang ?? "ru"
    ).toUpperCase()

    const lines = text.trim().split("\n")

    return [
        `> **🌐 ПЕРЕВОД · ${language}**`,
        ...lines.map(line => line.length ? `> ${line}` : ">")
    ].join("\n")
}

const handleMessageCreate = async (event: any) => {
    if (!settings.auto_translate) return

    const message = event?.message ?? event

    const id = message?.id
    const channelId = message?.channel_id
    const content = message?.content

    if (
        !id ||
        !channelId ||
        typeof content !== "string" ||
        !content.trim()
    ) return

    if (event?.otherPluginBypass || message?.otherPluginBypass) return

    const currentUserId = getCurrentUserId()

    // Не переводим собственные сообщения
    if (currentUserId && message?.author?.id === currentUserId) {
        return
    }

    if (inFlight.has(id) || translated.has(id)) return

    inFlight.add(id)

    try {
        // Защищаем упоминания и пользовательские эмодзи
        const tokenRegex = /<a?:\w+:\d+>|<@!?\d+>|<#\d+>|<@&\d+>/g

        const tokens: string[] = []

        const protectedText = content.replace(
            tokenRegex,
            (match: string) => {
                const index = tokens.push(match) - 1
                return ` [[${index}]] `
            }
        )

        // Перевод
        const result = await translateText(protectedText)

        let translatedText = result

        tokens.forEach((token, index) => {
            translatedText = translatedText.replace(
                new RegExp(`\\[\\[\\s*${index}\\s*\\]\\]`, "g"),
                token
            )
        })

        const originalMessage = MessageStore?.getMessage?.(
            channelId,
            id
        )

        if (!originalMessage) return

        const originalContent = originalMessage.content ?? content

        // Формируем выделенный перевод
        const formattedTranslation = formatTranslation(
            translatedText
        )

        translated.set(id, originalContent)

        // Оригинал сверху, перевод снизу
        const finalContent = settings.immersive_enabled
            ? `${originalContent}\n\n${formattedTranslation}`
            : formattedTranslation

        // Обновление отображения сообщения
        FluxDispatcher.dispatch({
            type: "MESSAGE_UPDATE",
            message: {
                id,
                channel_id: channelId,
                guild_id: ChannelStore?.getChannel?.(channelId)?.guild_id,
                content: finalContent
            },
            log_edit: false,
            otherPluginBypass: true
        })

    } catch (error) {
        logger.error(
            "[Dislate Auto RU] Translation failed:",
            error
        )
    } finally {
        inFlight.delete(id)
    }
}

export default () => {
    FluxDispatcher.subscribe(
        "MESSAGE_CREATE",
        handleMessageCreate
    )

    return () => {
        FluxDispatcher.unsubscribe(
            "MESSAGE_CREATE",
            handleMessageCreate
        )

        inFlight.clear()
        translated.clear()
    }
}

