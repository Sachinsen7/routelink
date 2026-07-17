import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Modal, Platform, Pressable, Text, View } from 'react-native'

import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { cn } from '../../utils/cn'
import { Button } from './Button'

type DateTimeFieldProps = {
    label: string
    mode: 'date' | 'time'
    value: Date | null
    placeholder: string
    minimumDate?: Date
    onChange: (date: Date) => void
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

    function handleChange(event: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS === 'android') {
            setOpen(false)
        }

        if (event.type === 'dismissed') return

        if (selected) {
            onChange(selected)
        }
    }

    const display = value
        ? mode === 'date'
            ? new Intl.DateTimeFormat('en-IN', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
              }).format(value)
            : new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(
                  value
              )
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

            {open && Platform.OS === 'android' && (
                <DateTimePicker
                    display="default"
                    minimumDate={minimumDate}
                    mode={mode}
                    onChange={handleChange}
                    value={value ?? new Date()}
                />
            )}

            {Platform.OS === 'ios' && (
                <Modal animationType="slide" transparent visible={open}>
                    <View className="flex-1 justify-end bg-black/30">
                        <View className="gap-4 rounded-t-[28px] bg-white p-6">
                            <DateTimePicker
                                display="spinner"
                                minimumDate={minimumDate}
                                mode={mode}
                                onChange={handleChange}
                                value={value ?? new Date()}
                            />
                            <Button label="Done" onPress={() => setOpen(false)} />
                        </View>
                    </View>
                </Modal>
            )}
        </View>
    )
}
