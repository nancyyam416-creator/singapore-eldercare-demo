declare module '*统一服务目录.js' {
  export const unifiedElderProfiles: Array<{ id: string; communityId: string }>;
  export function getUnifiedCommunityName(communityId: string): string;
  export function readUnifiedServiceDirectoryRuntime(): Parameters<typeof import('./appointmentData').normalizeAppointmentServiceDirectoryContract>[0];
  export function subscribeUnifiedServiceDirectoryRuntime(listener: (contract: unknown) => void): () => void;
}
