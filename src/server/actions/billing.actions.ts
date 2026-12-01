"use server";

const INCLUDED_MESSAGE =
  "Every feature is included in the £29 subscription. Packs are not added or removed separately.";

export async function addAddonToSubscription(_packId: string) {
  return { success: false as const, error: INCLUDED_MESSAGE };
}

export async function removeAddonFromSubscription(_packId: string) {
  return { success: false as const, error: INCLUDED_MESSAGE };
}
