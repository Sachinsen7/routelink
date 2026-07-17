import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Alert, Pressable, Text, View } from 'react-native'

import { BottomSheetModal } from '../ui/BottomSheetModal'
import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { cn } from '../../utils/cn'

type ChatSettingsSheetProps = {
    visible: boolean
    onClose: () => void
    muted: boolean
    onToggleMute: () => void
    onBlock: () => void
    onClear: () => void
}

function SettingsRow({
    icon,
    label,
    tone = 'default',
    onPress,
}: {
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']
    label: string
    tone?: 'default' | 'danger'
    onPress: () => void
}) {
    return (
        <Pressable
            className="flex-row items-center gap-4 rounded-[16px] px-4 py-4"
            onPress={onPress}
        >
            <View
                className={cn(
                    'h-10 w-10 items-center justify-center rounded-pill',
                    tone === 'danger' ? 'bg-danger-100' : 'bg-brand-100'
                )}
            >
                <MaterialCommunityIcons
                    color={tone === 'danger' ? colors.danger['500'] : colors.brand['700']}
                    name={icon}
                    size={20}
                />
            </View>
            <Text
                className={cn(
                    typography.classes.bodyMedium,
                    'text-base',
                    tone === 'danger' ? 'text-danger-500' : 'text-text-primary'
                )}
            >
                {label}
            </Text>
        </Pressable>
    )
}

export function ChatSettingsSheet({
    visible,
    onClose,
    muted,
    onToggleMute,
    onBlock,
    onClear,
}: ChatSettingsSheetProps) {
    function confirmBlock() {
        Alert.alert(
            'Block this traveler?',
            'They will no longer be able to send you messages in this conversation.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Block & Report',
                    style: 'destructive',
                    onPress: () => {
                        onBlock()
                        onClose()
                    },
                },
            ]
        )
    }

    function confirmClear() {
        Alert.alert(
            'Clear this conversation?',
            'All messages in this chat will be permanently deleted for both people.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear Chat',
                    style: 'destructive',
                    onPress: () => {
                        onClear()
                        onClose()
                    },
                },
            ]
        )
    }

    return (
        <BottomSheetModal onClose={onClose} title="Chat settings" visible={visible}>
            <View className="gap-1 px-4 pb-8 pt-2">
                <SettingsRow
                    icon={muted ? 'bell-outline' : 'bell-off-outline'}
                    label={muted ? 'Unmute notifications' : 'Mute notifications'}
                    onPress={() => {
                        onToggleMute()
                        onClose()
                    }}
                />
                <SettingsRow
                    icon="flag-outline"
                    label="Block & Report"
                    onPress={confirmBlock}
                    tone="danger"
                />
                <SettingsRow
                    icon="trash-can-outline"
                    label="Clear Chat"
                    onPress={confirmClear}
                    tone="danger"
                />
            </View>
        </BottomSheetModal>
    )
}
