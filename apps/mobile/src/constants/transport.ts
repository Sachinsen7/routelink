import type { ComponentProps } from 'react'
import type { MaterialCommunityIcons } from '@expo/vector-icons'

export type TransportMode = {
    value: string
    icon: ComponentProps<typeof MaterialCommunityIcons>['name']
    hasCapacity: boolean
}

export const TRANSPORT_MODES: TransportMode[] = [
    { value: 'Car', icon: 'car', hasCapacity: true },
    { value: 'Bike', icon: 'motorbike', hasCapacity: true },
    { value: 'Auto', icon: 'rickshaw', hasCapacity: true },
    { value: 'Bus', icon: 'bus', hasCapacity: false },
    { value: 'Train', icon: 'train', hasCapacity: false },
    { value: 'Flight', icon: 'airplane', hasCapacity: false },
]
