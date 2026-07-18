import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { cn } from '../../utils/cn'
import { hapticSelection } from '../../utils/haptics'
import { BottomSheetModal } from './BottomSheetModal'

type DateTimeFieldProps = {
    label: string
    mode: 'date' | 'time'
    value: Date | null
    placeholder: string
    minimumDate?: Date
    onChange: (date: Date) => void
}

export function buildDateOptions(minimumDate?: Date, days = 30) {
    const start = minimumDate ? new Date(minimumDate) : new Date()
    start.setHours(0, 0, 0, 0)

    return Array.from({ length: days }, (_, index) => {
        const date = new Date(start)
        date.setDate(start.getDate() + index)
        return date
    })
}

export function buildTimeOptions() {
    return Array.from({ length: 48 }, (_, index) => {
        const date = new Date()
        date.setHours(Math.floor(index / 2), (index % 2) * 30, 0, 0)
        return date
    })
}

export function sameDay(a: Date, b: Date) {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    )
}

function sameTime(a: Date, b: Date) {
    return a.getHours() === b.getHours() && a.getMinutes() === b.getMinutes()
}

export function dateOptionLabel(date: Date) {
    const today = new Date()
    const tomorrow = new Date()
    tomorrow.setDate(today.getDate() + 1)

    if (sameDay(date, today)) return 'Today'
    if (sameDay(date, tomorrow)) return 'Tomorrow'

    return new Intl.DateTimeFormat('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    }).format(date)
}

function timeOptionLabel(date: Date) {
    return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(date)
}

export function DateTimeField({
    label,
    mode,
    value,
    placeholder,
    minimumDate,
    onChange,
}: DateTimeFieldProps) {
    const [open, setOpen] = useState(false)

    const options = useMemo(
        () => (mode === 'date' ? buildDateOptions(minimumDate) : buildTimeOptions()),
        [mode, minimumDate]
    )

    const display = value
        ? mode === 'date'
            ? dateOptionLabel(value)
            : timeOptionLabel(value)
        : placeholder

    return (
        <View className="gap-2">
            <Text
                className={cn(
                    typography.classes.label,
                    'text-[11px] uppercase tracking-[1.8px] text-text-muted'
                )}
            >
                {label}
            </Text>
            <Pressable
                className="min-h-14 flex-row items-center gap-3 rounded-[20px] bg-surface-highest px-4"
                onPress={() => setOpen(true)}
            >
                <Ionicons
                    color={colors.brand['700']}
                    name={mode === 'date' ? 'calendar-outline' : 'time-outline'}
                    size={18}
                />
                <Text
                    className={cn(
                        typography.classes.bodyMedium,
                        'py-4 text-base',
                        value ? 'text-text-primary' : 'text-text-muted'
                    )}
                >
                    {display}
                </Text>
            </Pressable>

            <BottomSheetModal onClose={() => setOpen(false)} title={label} visible={open}>
                <ScrollView className="px-4 py-2">
                    {options.map((option) => {
                        const selected = value
                            ? mode === 'date'
                                ? sameDay(option, value)
                                : sameTime(option, value)
                            : false

                        return (
                            <Pressable
                                className={cn(
                                    'mx-2 mb-2 flex-row items-center justify-between rounded-[16px] px-4 py-4',
                                    selected ? 'bg-brand-100' : 'bg-transparent'
                                )}
                                key={option.toISOString()}
                                onPress={() => {
                                    hapticSelection()
                                    onChange(option)
                                    setOpen(false)
                                }}
                            >
                                <Text
                                    className={cn(
                                        typography.classes.bodyMedium,
                                        'text-base',
                                        selected ? 'text-brand-700' : 'text-text-primary'
                                    )}
                                >
                                    {mode === 'date' ? dateOptionLabel(option) : timeOptionLabel(option)}
                                </Text>
                                {selected && (
                                    <Ionicons
                                        color={colors.brand['700']}
                                        name="checkmark-circle"
                                        size={20}
                                    />
                                )}
                            </Pressable>
                        )
                    })}
                </ScrollView>
            </BottomSheetModal>
        </View>
    )
}
