import { Ionicons } from '@expo/vector-icons'
import type { PropsWithChildren } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { cn } from '../../utils/cn'

type BottomSheetModalProps = PropsWithChildren<{
    visible: boolean
    title: string
    onClose: () => void
}>

export function BottomSheetModal({ visible, title, onClose, children }: BottomSheetModalProps) {
    return (
        <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
            <Pressable className="flex-1 justify-end" onPress={onClose}>
                <Pressable
                    className="max-h-[75%] rounded-t-[28px] bg-white"
                    onPress={() => {}}
                    style={styles.sheet}
                >
                    <SafeAreaView edges={['bottom']}>
                        <View className="flex-row items-center justify-between px-6 pb-2 pt-5">
                            <Text
                                className={cn(
                                    typography.classes.headline,
                                    'text-lg text-text-primary'
                                )}
                            >
                                {title}
                            </Text>
                            <Ionicons color={colors.text.muted} name="close" onPress={onClose} size={22} />
                        </View>
                        {children}
                    </SafeAreaView>
                </Pressable>
            </Pressable>
        </Modal>
    )
}

const styles = StyleSheet.create({
    sheet: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.12,
        shadowRadius: 20,
        elevation: 16,
    },
})
