import { NextRequest } from "next/server";
import { ElevateUser } from "@/lib/elevate/auth";

/**
 * Elevate accounts are intentionally independent from Ekhaya Hub.
 * Store membership lookup is disabled until Elevate has its own store model.
 * Never query Hub's store_members or stores tables from this module.
 */
export type ElevateStoreMembership = {
  store_id: string;
  role: "owner" | "admin" | "manager" | "staff";
  store_name: string | null;
  store_description: string | null;
  store_slug: string | null;
  logo_url: string | null;
  support_email: string | null;
  support_phone: string | null;
};

export async function getElevateStoreMemberships(
  _request: NextRequest,
  _user: ElevateUser,
): Promise<ElevateStoreMembership[]> {
  return [];
}

export async function getElevateStoreIds(
  _request: NextRequest,
  _user: ElevateUser,
): Promise<string[]> {
  return [];
}

export async function canManageElevateStore(
  _request: NextRequest,
  _user: ElevateUser,
  _storeId: string,
): Promise<boolean> {
  return false;
}
