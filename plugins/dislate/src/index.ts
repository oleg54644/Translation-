import { storage } from "@vendetta/plugin"
import patchActionSheet from "./patches/ActionSheet"
import patchCommands from "./patches/Commands"
import patchAutoTranslate from "./patches/AutoTranslate"
import Settings from "./settings"

export const settings: {
    source_lang?: string // ???
    target_lang?: string
    translator?: number
    immersive_enabled?: boolean
    auto_translate?: boolean
} = storage

settings.target_lang ??= "ru"
settings.auto_translate ??= true
settings.translator ??= 1
settings.immersive_enabled ??= true

let patches = []

export default {
    onLoad: () => patches = [
        patchActionSheet(),
        patchCommands(),
        patchAutoTranslate()
    ],
    onUnload: () => { for (const unpatch of patches) unpatch() },
    settings: Settings
}
