import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

const canVibrate = Platform.OS !== 'web'

export function hapticTap() {
    if (!canVibrate) return
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
}

export function hapticSelection() {
    if (!canVibrate) return
    Haptics.selectionAsync()
}

export function hapticSuccess() {
    if (!canVibrate) return
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
}

export function hapticWarning() {
    if (!canVibrate) return
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
}
