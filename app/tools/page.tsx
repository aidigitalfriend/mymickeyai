import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function ToolsRedirectPage() {
  redirect('/mint?panel=tools');
}
