import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { ReactElement } from 'react'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Card } from '../../components/ui/Card'
import { typography } from '../../constants/typography'
import { useAuthFlowStore, type PreferredRole } from '../../store/authFlowStore'
import { cn } from '../../utils/cn'
import { hapticSelection } from '../../utils/haptics'
import type { AuthStackParamList } from '../../navigation/types'

type Props = NativeStackScreenProps<AuthStackParamList, 'RoleSelection'>

const roles: Array<{
    key: PreferredRole
    title: string
    description: string
    icon: ReactElement
}> = [
    {
        key: 'traveller',
        title: "I'm travelling and have space",
        description:
            'Heading somewhere by train, bus, or your own vehicle? Carry a package on the way and earn.',
        icon: <Ionicons color="#4648D4" name="navigate" size={26} />,
    },
    {
        key: 'sender',
        title: 'I need to send something',
        description:
            'Find a verified traveller already heading to your destination and get your package there.',
        icon: <MaterialCommunityIcons color="#4648D4" name="package-variant-closed" size={26} />,
    },
]

export function RoleSelectionScreen({ navigation }: Props) {
    const setPreferredRole = useAuthFlowStore((state) => state.setPreferredRole)

    function choose(role: PreferredRole) {
        hapticSelection()
        setPreferredRole(role)
        navigation.replace('LoginSignup')
    }

    return (
        <SafeAreaView className="flex-1 bg-surface-card">
            <View className="flex-1 gap-3 px-6 pt-10">
                <Text
                    className={cn(
                        typography.classes.display,
                        'text-[30px] leading-[36px] text-text-primary'
                    )}
                >
                    What brings you to movi?
                </Text>
                <Text
                    className={cn(
                        typography.classes.bodyMedium,
                        'text-base leading-7 text-text-secondary'
                    )}
                >
                    You can always do both later — this just sets up your home screen.
                </Text>

                <View className="mt-8 gap-4">
                    {roles.map((role) => (
                        <Pressable key={role.key} onPress={() => choose(role.key)}>
                            <Card className="flex-row items-start gap-4 rounded-[28px] bg-surface-card p-6">
                                <View className="h-14 w-14 items-center justify-center rounded-[20px] bg-brand-100">
                                    {role.icon}
                                </View>
                                <View className="flex-1 gap-1">
                                    <Text
                                        className={cn(
                                            typography.classes.headline,
                                            'text-lg text-text-primary'
                                        )}
                                    >
                                        {role.title}
                                    </Text>
                                    <Text
                                        className={cn(
                                            typography.classes.bodyMedium,
                                            'text-sm leading-6 text-text-secondary'
                                        )}
                                    >
                                        {role.description}
                                    </Text>
                                </View>
                            </Card>
                        </Pressable>
                    ))}
                </View>
            </View>

            <Pressable
                className="items-center pb-10 pt-4"
                onPress={() => navigation.replace('LoginSignup')}
            >
                <Text className={cn(typography.classes.label, 'text-sm text-text-muted')}>
                    I'll decide later
                </Text>
            </Pressable>
        </SafeAreaView>
    )
}
