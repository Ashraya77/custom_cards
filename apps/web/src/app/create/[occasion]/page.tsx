import {idSchema} from "@dearly/shared";
export const metadata={title:"Create a celebration",robots:{index:false,follow:false}};
import { selected, occasion, Status } from "../../../features/catalog";
import { Wizard } from "../../../features/editor/wizard";
import { notFound } from "next/navigation";
import "./editor.css";
export default async function Create({
  params,
  searchParams,
}: {
  params: Promise<{ occasion: string }>;
  searchParams: Promise<{ template?: string;id?:string }>;
}) {
  const {template:key,id}=await searchParams; if(id!==undefined&&!idSchema.safeParse(id).success)notFound()
  if (!key) notFound();
  const t = await selected(key);
  if (!t) return <Status failed />;
  if ((await params).occasion !== occasion(t).toLowerCase()) notFound();
  return <Wizard key={id??key} requested={id} template={t} />;
}
