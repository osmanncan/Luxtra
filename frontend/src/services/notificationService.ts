import Constants from 'expo-constants';
import { Platform } from 'react-native';

type NotificationsModule = typeof import('expo-notifications');

const isExpoGo = Constants.executionEnvironment === 'storeClient';
let notificationsModule: NotificationsModule | null | undefined;

const getNotificationsModule = (): NotificationsModule | null => {
    if (isExpoGo) return null;

    if (notificationsModule === undefined) {
        const Notifications = require('expo-notifications') as NotificationsModule;

        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowAlert: true,
                shouldPlaySound: true,
                shouldSetBadge: true,
                shouldShowBanner: true,
                shouldShowList: true,
            }),
        });

        notificationsModule = Notifications;
    }

    return notificationsModule;
};

export const NotificationService = {
    requestPermissions: async () => {
        const Notifications = getNotificationsModule();
        if (!Notifications) return false;

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            return false;
        }

        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('default', {
                name: 'default',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#10B981',
            });
        }

        return true;
    },

    scheduleNotification: async (
        id: string,
        title: string,
        body: string,
        triggerDate: Date,
        data: any = {}
    ) => {
        const Notifications = getNotificationsModule();
        if (!Notifications) return null;

        await NotificationService.cancelNotification(id);

        if (triggerDate.getTime() <= Date.now()) return null;

        try {
            
            return await Notifications.scheduleNotificationAsync({
                content: {
                    title,
                    body,
                    data: { ...data, localId: id },
                    sound: true,
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE, 
                    date: triggerDate,
                } as any,
                identifier: id,
            });
        } catch (error) {
            console.error('Error scheduling notification:', error);
            return null;
        }
    },

    cancelNotification: async (identifier: string) => {
        const Notifications = getNotificationsModule();
        if (!Notifications) return;

        try {
            await Notifications.cancelScheduledNotificationAsync(identifier);
        } catch (error) {
            
        }
    },

    cancelAll: async () => {
        const Notifications = getNotificationsModule();
        if (!Notifications) return;

        await Notifications.cancelAllScheduledNotificationsAsync();
    }
};
