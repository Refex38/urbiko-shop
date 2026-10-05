"use server";

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { db } from '@/src/prisma/db';
import { redirect } from 'next/navigation';

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const firstName = formData.get('firstName') as string;
  const lastName = formData.get('lastName') as string;
  const phone = formData.get('phone') as string;

  try {
    await db.orm.public.Profiles.where({ id: user.id }).update({
      firstName: firstName || null,
      lastName: lastName || null,
      phone: phone || null,
    });
    
    // Si queremos actualizar los metadatos de supabase tambien
    await supabase.auth.updateUser({
      data: { first_name: firstName, last_name: lastName, phone }
    });

  } catch (error: any) {
    redirect(`/profile/settings?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath('/profile');
  redirect('/profile/settings?success=true');
}

export async function updatePasswordFromProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  if (password !== confirmPassword) {
    redirect('/profile/settings?pwd_error=Las contraseñas no coinciden');
  }

  if (password.length < 6) {
    redirect('/profile/settings?pwd_error=La contraseña debe tener al menos 6 caracteres');
  }

  const { error } = await supabase.auth.updateUser({
    password: password
  });

  if (error) {
    redirect(`/profile/settings?pwd_error=${encodeURIComponent(error.message)}`);
  }

  redirect('/profile/settings?pwd_success=true');
}
