import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function POST(req: Request) {
  try {
    const data = await req.formData();
    const file: File | null = data.get('file') as unknown as File;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    const supabase = await createClient();

    // Create a unique name to avoid collisions
    const ext = file.name.split('.').pop() || 'jpg';
    const filename = `${Date.now()}-${Math.round(Math.random() * 1000)}.${ext}`;

    const { data: uploadData, error } = await supabase
      .storage
      .from('product-images')
      .upload(filename, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      throw error;
    }

    // Return just the filename, the frontend will construct the URL or we can return both.
    // Our components expect the full path for local or just the filename for supabase,
    // actually, let's just return the filename so it stores nicely in the DB
    return NextResponse.json({ success: true, url: filename });
  } catch (error: any) {
    console.error('Upload Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
