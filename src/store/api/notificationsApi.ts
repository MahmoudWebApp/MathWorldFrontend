import { createApi } from '@reduxjs/toolkit/query/react';
import { pickLocalizedField } from '@/i18n/text';
import { baseQuery } from './baseQuery';

export interface InboxNotification {
  Id: number;
  Type: string;
  TitleAr: string;
  TitleEn: string;
  TitleNl?: string | null;
  BodyAr: string;
  BodyEn: string;
  BodyNl?: string | null;
  TargetPath: string | null;
  CreatedAtUtc: string;
  ReadAtUtc: string | null;
}

export interface InboxSnapshot {
  Items: InboxNotification[];
  UnreadCount: number;
  TotalCount: number;
  HasMore: boolean;
  Skip: number;
  Take: number;
}

export interface ManagedInbox {
  Items: InboxNotification[];
  SnapshotId: number;
  TotalCount: number;
  HasMore: boolean;
  UnreadCount: number;
}
export interface InboxCursor { snapshotId?: number; beforeId?: number; beforeCreatedAt?: string }
export interface DeleteNoticeSelection { All: boolean; SnapshotId: number; Ids: number[] }

export interface StudentNotification {
  Id: number;
  Type: string;
  Title: string;
  Body: string;
  ActionPath?: string | null;
  CreatedAt: string;
  IsRead: boolean;
}

export interface StudentNotificationsPage {
  Notifications: StudentNotification[];
  Page: number;
  PageSize: number;
  Total: number;
  UnreadCount: number;
  HasMore: boolean;
}

// Backend filters by JWT identity and the last 30 days. No mock notifications.
export interface SendAdminNotificationRequest {
  learnerId: number;
  TitleAr: string;
  TitleEn: string;
  BodyAr: string;
  BodyEn: string;
  TargetPath?: string | null;
}

export type MobilePlatform = 'android'|'ios';
export interface MobileReleasePolicy {
  Enabled:boolean; LatestVersion:string; LatestBuild:number; MinimumBuild:number;
  StoreUrl:string; StoreConfirmed:boolean; NotesAr:string; NotesEn:string;
  Maintenance:boolean; MaintenanceAr:string; MaintenanceEn:string;
}
export interface MobileReleaseView {
  Revision:number; Policy:MobileReleasePolicy;
  History:{Revision:number; ActorUserId:number; CreatedAtUtc:string; Policy:MobileReleasePolicy}[];
}

export const notificationsApi = createApi({
  reducerPath: 'notificationsApi',
  baseQuery,
  tagTypes: ['Inbox','MobileRelease'],
  endpoints: (builder) => ({
    getMobileRelease:builder.query<MobileReleaseView,MobilePlatform>({query:platform=>'/admin/mobile/releases/'+platform,providesTags:(_r,_e,p)=>[{type:'MobileRelease',id:p}]}),
    saveMobileRelease:builder.mutation<{Revision:number;Policy:MobileReleasePolicy},{platform:MobilePlatform;Revision:number;Policy:MobileReleasePolicy}>({query:({platform,...body})=>({url:'/admin/mobile/releases/'+platform,method:'PUT',body}),invalidatesTags:(_r,e,a)=>e?[]:[{type:'MobileRelease',id:a.platform}]}),
    getManagedInbox: builder.query<ManagedInbox, InboxCursor>({
      query: (params) => ({url:'/notifications/v2/managed',params}),
      keepUnusedDataFor: 0,
    }),
    deleteNoticeSelection: builder.mutation<{DeletedCount:number},DeleteNoticeSelection>({
      query: body=>({url:'/notifications/v2/delete-selection',method:'POST',body}),
      invalidatesTags:['Inbox'],
    }),
    getInbox: builder.query<InboxSnapshot, void>({
      query: () => ({ url: '/notifications/v2', params: { take: 5 } }),
      providesTags: ['Inbox'],
    }),
    getInboxPage: builder.query<InboxSnapshot, { skip: number; take?: number }>({
      query: ({ skip, take = 30 }) => ({
        url: '/notifications/v2',
        params: { take, skip },
      }),
      providesTags: ['Inbox'],
    }),
    // Adapt the newer unified inbox response to the paginated student UI.
    listNotifications: builder.query<StudentNotificationsPage, {
      page?: number;
      pageSize?: number;
      locale?: string;
    }>({
      query: ({ page = 1, pageSize = 20 }) => ({
        url: '/notifications',
        params: { take: pageSize, skip: (page - 1) * pageSize },
      }),
      transformResponse: (data: InboxSnapshot, _meta, args) => {
        const { page = 1, pageSize = 20, locale = 'ar' } = args;
        return {
          Notifications: data.Items.map(item => ({
            Id: item.Id,
            Type: item.Type,
            Title: pickLocalizedField(locale, {
              ar: item.TitleAr,
              en: item.TitleEn,
              nl: item.TitleNl,
            }),
            Body: pickLocalizedField(locale, {
              ar: item.BodyAr,
              en: item.BodyEn,
              nl: item.BodyNl,
            }),
            ActionPath: item.TargetPath,
            CreatedAt: item.CreatedAtUtc,
            IsRead: item.ReadAtUtc != null,
          })),
          Page: page,
          PageSize: pageSize,
          Total: data.TotalCount,
          UnreadCount: data.UnreadCount,
          HasMore: data.HasMore,
        };
      },
      providesTags: ['Inbox'],
    }),
    notificationUnreadCount: builder.query<{ UnreadCount: number }, void>({
      query: () => ({ url: '/notifications', params: { take: 1 } }),
      transformResponse: (data: InboxSnapshot) => ({
        UnreadCount: data.UnreadCount,
      }),
      providesTags: ['Inbox'],
    }),
    markNotificationRead: builder.mutation<void, number>({
      query: (id) => ({ url: `/notifications/v2/${id}/read`, method: 'PUT' }),
      invalidatesTags: ['Inbox'],
    }),
    markAllNotificationsRead: builder.mutation<void, void>({
      query: () => ({ url: '/notifications/v2/read-all', method: 'PUT' }),
      invalidatesTags: ['Inbox'],
    }),
    sendContact:builder.mutation<{Received:boolean},{Name:string;Email:string;Category:string;Subject:string;Message:string}>({query:body=>({url:'/contact',method:'POST',body})}),
    sendAdminBroadcast:builder.mutation<{Sent:number},Omit<SendAdminNotificationRequest,'learnerId'>>({
      query:({TargetPath,...body})=>({url:'/admin/notifications/announce',method:'POST',body:{...body,ActionPath:TargetPath}}),
    }),
    getAdminEmailStatus: builder.query<{ IsConfigured: boolean }, void>({
      query: () => ({ url: '/admin/notifications/email-status' }),
    }),
    sendAdminEmail: builder.mutation<
      { Queued?: boolean; EmailSent?: boolean; UserId: number; NoticeId?: number },
      SendAdminNotificationRequest
    >({
      query: ({ learnerId, ...body }) => ({
        url: `/admin/notifications/email/learners/${learnerId}`,
        method: 'POST',
        body,
      }),
    }),
    sendAdminNotification: builder.mutation<
      { Id: number; UserId: number; CreatedAtUtc: string },
      SendAdminNotificationRequest
    >({
      query: ({ learnerId, ...body }) => ({
        url: `/admin/notifications/learners/${learnerId}`,
        method: 'POST',
        body: {...body,IncludeOptionalEmail:false},
      }),
    }),
  }),
});

export const {
  useGetMobileReleaseQuery,
  useSaveMobileReleaseMutation,
  useGetInboxQuery,
  useLazyGetManagedInboxQuery,
  useDeleteNoticeSelectionMutation,
  useGetInboxPageQuery,
  useListNotificationsQuery,
  useNotificationUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useSendAdminNotificationMutation,
  useSendAdminBroadcastMutation,
  useSendContactMutation,
  useGetAdminEmailStatusQuery,
  useSendAdminEmailMutation,
} = notificationsApi;
