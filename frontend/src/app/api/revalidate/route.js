import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const secret = request.headers.get('x-revalidate-secret');
    if (process.env.REVALIDATE_SECRET && secret !== process.env.REVALIDATE_SECRET) {
      return NextResponse.json({ success: false, error: 'Invalid secret' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    if (body.path) revalidatePath(body.path);
    if (body.tag) revalidateTag(body.tag);

    return NextResponse.json({ success: true, revalidated: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
