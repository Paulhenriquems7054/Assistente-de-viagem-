import { Profile } from '../types';

// --- SIMULAÇÃO DO SUPABASE ---
// Este arquivo simula as chamadas que seriam feitas para um backend Supabase.
// Em um projeto real, você usaria o cliente oficial do Supabase aqui.

const MOCK_USER_ID = '12345-abcde';

const mockProfile: Profile = {
  id: MOCK_USER_ID,
  fullName: 'Alex Doe',
  email: 'alex.doe@example.com',
  avatarUrl: `https://i.pravatar.cc/150?u=${MOCK_USER_ID}`
};

// Simula a latência da rede
const networkDelay = (ms: number) => new Promise(res => setTimeout(res, ms));

export const getProfile = async (): Promise<Profile> => {
  console.log('SupabaseService: Fetching profile...');
  await networkDelay(500);
  const profileFromStorage = localStorage.getItem('currentUserProfile');
  if (profileFromStorage) {
    return JSON.parse(profileFromStorage);
  }
  return mockProfile;
};

export const updateProfile = async (updates: { fullName: string; avatarUrl?: string }): Promise<void> => {
  console.log('SupabaseService: Updating profile with', updates);
  await networkDelay(1000);
  if (updates.fullName.toLowerCase().includes('error')) {
      throw new Error("Não foi possível salvar o perfil. Tente novamente.");
  }
  const currentProfile = await getProfile();
  const updatedProfile = { ...currentProfile, ...updates };
  localStorage.setItem('currentUserProfile', JSON.stringify(updatedProfile));
  console.log('SupabaseService: Profile updated!', updatedProfile);
};

export const updateUserEmail = async (email: string): Promise<void> => {
    console.log('SupabaseService: Updating email to', email);
    await networkDelay(1000);
    if(email.toLowerCase().includes('error')) {
        throw new Error("Este e-mail é inválido ou já está em uso.");
    }
    const currentProfile = await getProfile();
    const updatedProfile = { ...currentProfile, email };
    localStorage.setItem('currentUserProfile', JSON.stringify(updatedProfile));
    console.log('SupabaseService: Email updated!');
};


export const updateUserPassword = async (password: string): Promise<void> => {
    console.log('SupabaseService: Updating password...');
    await networkDelay(1000);
    if (password.length < 6) {
        throw new Error("A senha deve ter pelo menos 6 caracteres.");
    }
    console.log('SupabaseService: Password updated successfully!');
};

export const uploadAvatar = async (file: File): Promise<string> => {
    console.log('SupabaseService: Uploading avatar...', file.name);
    await networkDelay(1500);
    
    // Em um app real, aqui você faria o upload para o Supabase Storage
    // e retornaria a URL pública.
    // ex: const { data, error } = await supabase.storage.from('avatars').upload(path, file);
    // return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;

    // Para simulação, vamos usar um Object URL para preview local.
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const tempUrl = reader.result as string;
             // Simulamos salvar a URL (que seria a do Supabase) no perfil
            getProfile().then(profile => {
                const updatedProfile = { ...profile, avatarUrl: tempUrl };
                localStorage.setItem('currentUserProfile', JSON.stringify(updatedProfile));
            });
            resolve(tempUrl);
        };
        reader.readAsDataURL(file);
    });
};