import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrganizationAccess } from "@/lib/permissions";
import { assertSameOrigin, jsonError, safeError } from "@/lib/http";

export const runtime = "nodejs";
const objectives=["BRAND_AWARENESS","LEAD_GENERATION","WEBSITE_TRAFFIC","SALES","COMMUNITY_GROWTH","OTHER"] as const;
const channels=["FACEBOOK","INSTAGRAM","TIKTOK","LINKEDIN","YOUTUBE","X","MULTI_CHANNEL"] as const;
const managers=["OWNER","ADMIN","MANAGER"] as const;
const schema=z.object({
 name:z.string().trim().min(2).max(140).optional(),objective:z.enum(objectives).optional(),
 channels:z.array(z.enum(channels)).min(1).max(7).optional(),status:z.enum(["DRAFT","READY","ARCHIVED"]).optional(),
 budgetAmount:z.number().finite().nonnegative().max(1000000000).nullable().optional(),budgetCurrency:z.string().regex(/^[A-Z]{3}$/).optional(),
 startsAt:z.string().datetime().nullable().optional(),endsAt:z.string().datetime().nullable().optional(),
 landingUrl:z.string().url().max(2048).nullable().optional(),notes:z.string().trim().max(5000).nullable().optional(),
}).strict().refine(value=>Object.keys(value).length>0,"Aucune modification fournie");

export async function PATCH(request:NextRequest,context:{params:Promise<{campaignId:string}>}) {
 const { campaignId } = await context.params;
 const originError=assertSameOrigin(request); if(originError)return originError;
 try {
  const user=await getCurrentUser(); if(!user)return jsonError("Authentification requise.",401);
  const parsed=schema.safeParse(await request.json().catch(()=>null)); if(!parsed.success)return jsonError("Modifications invalides.",400);
  const current=await db.campaign.findUnique({where:{id:campaignId},select:{id:true,organizationId:true,startsAt:true,endsAt:true}});
  if(!current)return jsonError("Campagne introuvable.",404);
  const membership=await getOrganizationAccess(user.id,current.organizationId);
  if(!membership)return jsonError("Campagne introuvable.",404);
  if(!managers.includes(membership.role as typeof managers[number]))return jsonError("Droits insuffisants pour gérer les campagnes.",403);
  const data=parsed.data;
  const startsAt=data.startsAt===undefined?current.startsAt:(data.startsAt?new Date(data.startsAt):null);
  const endsAt=data.endsAt===undefined?current.endsAt:(data.endsAt?new Date(data.endsAt):null);
  if(startsAt&&endsAt&&endsAt<startsAt)return jsonError("La date de fin doit être postérieure à la date de début.",400);
  if(data.landingUrl&&!["http:","https:"].includes(new URL(data.landingUrl).protocol))return jsonError("L’URL de destination doit utiliser HTTP ou HTTPS.",400);
  const campaign=await db.campaign.update({where:{id:current.id},data:{...data,...(data.startsAt!==undefined?{startsAt}:{}),...(data.endsAt!==undefined?{endsAt}:{})},select:{id:true,name:true,objective:true,channels:true,status:true,budgetAmount:true,budgetCurrency:true,startsAt:true,endsAt:true,landingUrl:true,notes:true,createdAt:true,updatedAt:true}});
  return NextResponse.json({campaign});
 } catch(error) { safeError(error); return jsonError("Impossible de modifier la campagne.",500); }
}

export async function DELETE(request:NextRequest,context:{params:Promise<{campaignId:string}>}) {
 const { campaignId } = await context.params;
 const originError=assertSameOrigin(request); if(originError)return originError;
 try {
  const user=await getCurrentUser(); if(!user)return jsonError("Authentification requise.",401);
  const current=await db.campaign.findUnique({where:{id:campaignId},select:{id:true,organizationId:true}});
  if(!current)return jsonError("Campagne introuvable.",404);
  const membership=await getOrganizationAccess(user.id,current.organizationId);
  if(!membership)return jsonError("Campagne introuvable.",404);
  if(!["OWNER","ADMIN"].includes(membership.role as string))return jsonError("Seuls les propriétaires et administrateurs peuvent supprimer une campagne.",403);
  await db.campaign.delete({where:{id:current.id}});
  return NextResponse.json({success:true});
 } catch(error) { safeError(error); return jsonError("Impossible de supprimer la campagne.",500); }
}
