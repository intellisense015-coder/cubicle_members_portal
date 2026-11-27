"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAdminAnnouncement, createAdminInvoice, createAdminMember, createAdminRoom, getAdminState, listAdminAnnouncements, listAdminAuditLogs, listAdminBookings, listAdminInvoices, listAdminIssues, listAdminMembers, listAdminNotifications, listAdminReviews, listAdminRooms, listAdminSchedules, listAdminVisitors, markAdminNotificationRead, markAllAdminNotificationsRead, moderateAdminReview, toggleAdminRoom, updateAdminAnnouncement, updateAdminBooking, updateAdminIssue, updateAdminMember, updateAdminRoom, updateAdminVisitor, updateMemberPortalAccess, updateMemberStatus, verifyAdminInvoice } from "./admin-mock-service";
import type { Announcement, BookingStatus } from "./types";
import type { AdminIssueStatus, AdminVisitor, CreateInvoiceInput, CreateMemberInput, CreateRoomInput, MemberAccountStatus, PortalAccessStatus } from "./admin-types";

const adminKey = ["admin-state"];
function useAdminSync() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const refresh = () => { void queryClient.invalidateQueries({ queryKey: adminKey }); };
    window.addEventListener("storage", refresh);
    window.addEventListener("cubicle-demo-sync", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("cubicle-demo-sync", refresh);
    };
  }, [queryClient]);
}
function useAdminList<T>(key: string, queryFn: () => Promise<T>) {
  useAdminSync();
  return useQuery({ queryKey: [...adminKey, key], queryFn, staleTime: 0, refetchOnWindowFocus: true });
}
function useAdminMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) { const queryClient = useQueryClient(); return useMutation({ mutationFn, onSuccess: () => { void queryClient.invalidateQueries({ queryKey: adminKey }); } }); }

export function useAdminState() { useAdminSync(); return useQuery({ queryKey: adminKey, queryFn: getAdminState, staleTime: 0, refetchOnWindowFocus: true }); }
export function useAdminMembers() { return useAdminList("members", listAdminMembers); }
export function useAdminRooms() { return useAdminList("rooms", listAdminRooms); }
export function useAdminBookings() { return useAdminList("bookings", listAdminBookings); }
export function useAdminSchedules() { return useAdminList("schedules", listAdminSchedules); }
export function useAdminVisitors() { return useAdminList("visitors", listAdminVisitors); }
export function useAdminIssues() { return useAdminList("issues", listAdminIssues); }
export function useAdminAnnouncements() { return useAdminList("announcements", listAdminAnnouncements); }
export function useAdminInvoices() { return useAdminList("invoices", listAdminInvoices); }
export function useAdminNotifications() { return useAdminList("notifications", listAdminNotifications); }
export function useAdminReviews() { return useAdminList("reviews", listAdminReviews); }
export function useAdminAuditLogs() { return useAdminList("audit-logs", listAdminAuditLogs); }

export function useCreateAdminMember() { return useAdminMutation((input: CreateMemberInput) => createAdminMember(input)); }
export function useUpdateAdminMember() { return useAdminMutation((args: [string, Partial<CreateMemberInput>]) => updateAdminMember(args[0], args[1])); }
export function useUpdateMemberStatus() { return useAdminMutation((args: [string, MemberAccountStatus]) => updateMemberStatus(args[0], args[1])); }
export function useUpdateMemberPortalAccess() { return useAdminMutation((args: [string, PortalAccessStatus, string?]) => updateMemberPortalAccess(args[0], args[1], args[2])); }
export function useModerateAdminReview() { return useAdminMutation((args: [string, "pending" | "published", string?]) => moderateAdminReview(args[0], args[1], args[2])); }
export function useCreateAdminRoom() { return useAdminMutation((input: CreateRoomInput) => createAdminRoom(input)); }
export function useUpdateAdminRoom() { return useAdminMutation((args: [string, Partial<CreateRoomInput>]) => updateAdminRoom(args[0], args[1])); }
export function useToggleAdminRoom() { return useAdminMutation((id: string | [string]) => toggleAdminRoom(Array.isArray(id) ? id[0] : id)); }
export function useUpdateAdminBooking() { return useAdminMutation((args: [string, BookingStatus, string?]) => updateAdminBooking(args[0], args[1], args[2])); }
export function useUpdateAdminVisitor() { return useAdminMutation((args: [string, AdminVisitor["status"]]) => updateAdminVisitor(args[0], args[1])); }
export function useUpdateAdminIssue() { return useAdminMutation((args: [string, AdminIssueStatus, string]) => updateAdminIssue(args[0], args[1], args[2])); }
export function useCreateAdminAnnouncement() { return useAdminMutation((input: Pick<Announcement, "title" | "body" | "category" | "expires_at"> & { is_published: boolean }) => createAdminAnnouncement(input)); }
export function useUpdateAdminAnnouncement() { return useAdminMutation((args: [string, Partial<Pick<Announcement, "is_published" | "is_pinned" | "title" | "body" | "category" | "expires_at">>]) => updateAdminAnnouncement(args[0], args[1])); }
export function useCreateAdminInvoice() { return useAdminMutation((input: CreateInvoiceInput) => createAdminInvoice(input)); }
export function useVerifyAdminInvoice() { return useAdminMutation((args: [string, string]) => verifyAdminInvoice(args[0], args[1])); }
export function useMarkAdminNotificationRead() { return useAdminMutation((id: string) => markAdminNotificationRead(id)); }
export function useMarkAllAdminNotificationsRead() { return useAdminMutation((_unused: undefined) => markAllAdminNotificationsRead()); }
