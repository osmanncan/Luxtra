import { reminderInstant, dayKey } from '../utils/dates';
import type { Subscription, Task } from '../store/useStore';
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

async function prepareChannel(Notifications: NotificationsModule) {
  if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#10B981',
      });
  }
}

type PlanResult = { permitted: boolean | null; failed:string[]; scheduled: string[] };
let reconcileQueue: Promise<PlanResult> = Promise.resolve({permitted:false,scheduled:[],failed:[]});
export const NotificationService = {
    reconcile: (state: { ownerId: string | null; notificationsEnabled: boolean | null; notificationTime: string; language: string; subscriptions: Subscription[]; tasks: Task[] }) => {
      reconcileQueue = reconcileQueue.then(async () => {
        const result: PlanResult = {permitted:false,scheduled:[],failed:[]};
        const Notifications = getNotificationsModule();
        if (!Notifications) return result;
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();
        const keep = new Set<string>();
        const cleanup = async () => {
          for (const item of scheduled) {
            if (item.content.data?.localId && !keep.has(item.identifier))
              await Notifications.cancelScheduledNotificationAsync(item.identifier);
          }
        };
        if (!state.ownerId || !state.notificationsEnabled) {await cleanup();return result;}
        const permission = await Notifications.getPermissionsAsync();
        if (permission.status !== 'granted') {
          await cleanup();
          result.permitted = permission.status === 'undetermined' ? null : false;
          return result;
        }
        await prepareChannel(Notifications);
        result.permitted = true;
        const records = [
          ...state.subscriptions.filter(s => !s.isPaid).map(s => ({ ...s, title: s.name, date: s.nextBillingDate, type: 'subscription' })),
          ...state.tasks.filter(t => !t.isCompleted).map(t => ({ ...t, date: t.dueDate, type: 'responsibility' })),
        ];
        for (const record of records) {
          const date = reminderInstant(record.date, record, state.notificationTime);
          if (date.getTime() <= Date.now() || dayKey(date)>dayKey(record.date)) continue;
          const identifier=record.type+'-'+record.id+'-'+date.getTime();
          const existing=scheduled.find(s=>s.identifier===identifier && s.content.data?.owner===state.ownerId && s.content.data?.language===state.language);
          const body=({tr:'Hatırlatıcı',en:'Reminder',es:'Recordatorio',de:'Erinnerung',fr:'Rappel',it:'Promemoria',pt:'Lembrete',ar:'تذكير'} as Record<string,string>)[state.language] ?? 'Reminder';
          if ((existing && existing.content.body===body) || await NotificationService.scheduleNotification(identifier,'Luxtra',body,date,{id:record.id,type:record.type,owner:state.ownerId,language:state.language})) {
            keep.add(identifier); result.scheduled.push(record.id);
          } else {
            result.failed.push(record.id);
            for(const item of scheduled) if(item.content.data?.owner===state.ownerId && item.content.data?.id===record.id && item.content.data?.type===record.type) keep.add(item.identifier);
          }
        }
        await cleanup();
        return result;
      }).catch(error => {
        console.warn('Reminder scheduling failed', error);
        return {permitted:false,scheduled:[],failed:[]};
      });
      return reconcileQueue;
    },
    listen: (open:(data:Record<string,unknown>)=>void) => {
      const native=getNotificationsModule();
      if(!native) return ()=>{};
      let active=true, last='';
      const handle=(response:import('expo-notifications').NotificationResponse|null)=>{
        if(!active || !response || last===response.notification.request.identifier) return;
        last=response.notification.request.identifier;
        open(response.notification.request.content.data ?? {});
        void native.clearLastNotificationResponseAsync().catch(()=>{});
      };
      const listener=native.addNotificationResponseReceivedListener(handle);
      void native.getLastNotificationResponseAsync().then(handle).catch(()=>{});
      return ()=>{active=false;listener.remove()};
    },
    requestPermissions: async () => {
        const Notifications = getNotificationsModule();
        if (!Notifications) return false;

        await prepareChannel(Notifications);
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            return false;
        }

        return true;
    },

    scheduleNotification: async (
        id: string,
        title: string,
        body: string,
        triggerDate: Date,
        data: Record<string, unknown> = {}
    ) => {
        const Notifications = getNotificationsModule();
        if (!Notifications) return null;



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
                    ...(Platform.OS==='android'?{channelId:'default'}:{}),
                    date: triggerDate,
                },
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
