"use server";

import { revalidatePath } from "next/cache";
import { updateRecordStatusByKey } from "@/lib/data/records";

export async function updateRecordStatusAction(formData: FormData): Promise<void> {
  const recordKeyValue = formData.get("recordKey");
  const nextStatusValue = formData.get("nextStatus");
  const returnTimeValue = formData.get("returnTime");

  if (typeof recordKeyValue !== "string" || !recordKeyValue) {
    throw new Error("Invalid record key");
  }

  if (nextStatusValue !== "returned" && nextStatusValue !== "borrowed") {
    throw new Error("Invalid status");
  }

  const didReturn = nextStatusValue === "returned";
  const returnTime = didReturn && typeof returnTimeValue === "string" && returnTimeValue
    ? new Date(returnTimeValue)
    : undefined;

  if (didReturn && returnTime && Number.isNaN(returnTime.getTime())) {
    throw new Error("Invalid return time");
  }

  await updateRecordStatusByKey(recordKeyValue, didReturn, returnTime);
  revalidatePath("/records");
}
