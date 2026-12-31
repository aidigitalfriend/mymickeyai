import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function ToolkitRedirectPage() {
  redirect('/mint?panel=toolskit');
}
