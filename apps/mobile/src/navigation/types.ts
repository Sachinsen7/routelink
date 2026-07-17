import type { NavigatorScreenParams } from '@react-navigation/native'

export type AuthStackParamList = {
    Onboarding: undefined
    RoleSelection: undefined
    LoginSignup: undefined
    OtpVerification: undefined
}

export type MainTabParamList = {
    Home: undefined
    Discover: undefined
    Post: undefined
    Chat: undefined
    Profile: undefined
}

export type MapPickerMode = 'origin' | 'destination'

export type PickedLocation = {
    mode: MapPickerMode
    latitude: number
    longitude: number
    label: string
}

export type RootStackParamList = {
    Auth: NavigatorScreenParams<AuthStackParamList>
    MainTabs: NavigatorScreenParams<MainTabParamList>
    Verification: undefined
    RouteDetail: { routeId: string }
    PostRoute: { pickedLocation?: PickedLocation } | undefined
    Notifications: undefined
    Payment: { routeRequestId: string; amount: number; routeLabel?: string }
    ChatRoom: {
        roomId?: string
        routeId?: string
        partnerName?: string
        partnerSubtitle?: string
    }
    Navigation: {
        routeId?: string
        originLat: number
        originLng: number
        destLat: number
        destLng: number
        originLabel?: string
        destLabel?: string
    }
    MapPicker: {
        mode: MapPickerMode
        initialLat?: number
        initialLng?: number
        initialLabel?: string
    }
}
