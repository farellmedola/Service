import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";
const channels = ["FACEBOOK", "INSTAGRAM", "TIKTOK", "LINKEDIN", "YOUTUBE", "X", "MULTI_CHANNEL"] as const;
const objectives = ["BRAND_AWARENESS", "LEAD_GENERATION", "WEBSITE_TRAFFIC", "SALES", "COMMUNITY_GROWTH", "OTHER"] as const;
const managers = ["OWNER", "ADMIN", "MANAGER"] as const;
const campaignSelect = { id:true,name:true,objective:true,channels:true,status:true,budgetAmount:true,budgetCurrency:true,startsAt:true,endsAt:true,landingUrl:true,notes:true,createdAt:true,updatedAt:true,createdBy:{select:{id:true,name:true}} };
const createSchema = z.object({
 organizationId:z.string().min(1).max(64),name:z.string().trim().min(2).max(140),objective:z.enum(objectives),
 channels:z.array(z.enum(channels)).min(1).max(7),status:z.enum(["DRAFT","READY"]).default("DRAFT"),
 budgetAmount:z.number().finite().nonnegative().max(1000000000).nullable().optional(),
 budgetCurrency:z.string().regex(/^[A-Z]{3}$/).default("USD"),
 startsAt:z.string().datetime().nullable().optional(),endsAt:z.string().datetime().nullable().optional(),
 landingUrl:z.string().url().max(2048).nullable().optional(),notes:z.string().trim().max(5000).nullable().optional(),
}).strict();

export async function GET(request:NextRequest) {
 try {
  const user=await getCurrentUser(); if(!user)return jsonError("Authentification requise.",401);
  const organizationId=request.nextUrl.searchParams.get("organizationId")?.trim();
  if(!organizationId)return jsonError("organizationId est obligatoire.",400);
  const membership=await getOrganizationAccess(user.id,organizationId);
  if(!membership)return jsonError("Organisation introuvable.",404);
  const campaigns=await db.campaign.findMany({where:{organizationId},select:campaignSelect,orderBy:{updatedAt:"desc"},take:100});
  return NextResponse.json({campaigns,count:campaigns.length});
 } catch(error) { safeError(error); return jsonError("Impossible de charger les campagnes.",500); }
}

export async function POST(request:NextRequest) {
 const originError=assertSameOrigin(request); if(originError)return originError;
 try {
  const user=await getCurrentUser(); if(!user)return jsonError("Authentification requise.",401);
  const parsed=createSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return jsonError("Données de campagne invalides.",400);
  const data=parsed.data;
  const membership=await getOrganizationAccess(user.id,data.organizationId);
  if(!membership)return jsonError("Organisation introuvable.",404);
  if(!managers.includes(membership.role as typeof managers[number]))return jsonError("Droits insuffisants pour gérer les campagnes.",403);
  const startsAt=data.startsAt?new Date(data.startsAt):null, endsAt=data.endsAt?new Date(data.endsAt):null;
  if(startsAt&&endsAt&&endsAt<startsAt)return jsonError("La date de fin doit être postérieure à la date de début.",400);
  if(data.landingUrl&&!["http:","https:"].includes(new URL(data.landingUrl).protocol))return jsonError("L’URL de destination doit utiliser HTTP ou HTTPS.",400);
  const campaign=await db.campaign.create({data:{organizationId:data.organizationId,createdById:user.id,name:data.name,objective:data.objective,channels:data.channels,status:data.status,budgetAmount:data.budgetAmount??null,budgetCurrency:data.budgetCurrency,startsAt,endsAt,landingUrl:data.landingUrl??null,notes:data.notes??null},select:campaignSelect});
  return NextResponse.json({campaign},{status:201});
 } catch(error) { safeError(error); return jsonError("Impossible d’enregistrer la campagne.",500); }
}
