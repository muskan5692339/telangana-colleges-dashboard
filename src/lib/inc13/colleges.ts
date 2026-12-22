import { INC13_SOURCE_OVERLAY } from "@/lib/inc13-source";
import type { CollegeRef } from "@/lib/inc13/types";

export function inc13CollegeDirectory(): CollegeRef[] {
  return INC13_SOURCE_OVERLAY.colleges.map((college) => ({
    slug: college.slug,
    name: college.name,
  }));
}
