"use server";

import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { ActionResult } from "@/types/databases.types";

const UNIQUE_VIOLATION = "23505";

export async function addFriend(friendId: string): Promise<ActionResult> {
  const { error } = await createClient(cookies())
    .from("user_relation")
    .insert({ id_other_user: friendId, state_relation: 0 });
  if (error?.code === UNIQUE_VIOLATION) return { error: "This person is already in your friends." };
  if (error) {
    console.error("addFriend:", error.message);
    return { error: "This friend could not be added." };
  }
  return { error: null };
}

export async function removeFriend(friendId: string): Promise<ActionResult> {
  // The database only shows relations of the signed-in user, whatever the side.
  const supabase = createClient(cookies());
  const sides = ["id_user", "id_other_user"] as const;
  const results = await Promise.all(sides.map((side) => supabase.from("user_relation").delete().eq(side, friendId)));
  const failed = results.find((result) => result.error);
  if (failed) {
    console.error("removeFriend:", failed.error?.message);
    return { error: "This friend could not be removed." };
  }
  return { error: null };
}
