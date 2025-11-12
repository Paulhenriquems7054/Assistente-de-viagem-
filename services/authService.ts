import { Profile } from '../types';

// Simula um serviço de autenticação completo usando o localStorage

const USERS_STORAGE_KEY = 'travel_app_users';

// Simula a latência da rede
const networkDelay = (ms: number) => new Promise(res => setTimeout(res, ms));

interface UserCredentials {
    username: string;
    passwordHash: string; // Nota: Para esta simulação, a senha é armazenada em texto plano.
}

const saveUsers = (users: UserCredentials[]) => {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};

const getUsers = (): UserCredentials[] => {
    const usersJson = localStorage.getItem(USERS_STORAGE_KEY);
    if (!usersJson) {
        // Se não houver usuários salvos, cria um usuário 'demo' padrão
        // para garantir que a funcionalidade de armazenamento local esteja ativa desde o início.
        const defaultUsers = [{ username: 'demo', passwordHash: 'demo' }];
        saveUsers(defaultUsers);
        return defaultUsers;
    }
    return JSON.parse(usersJson);
};

export const register = async (name: string, password: string): Promise<{ user: Profile }> => {
    console.log('AuthService: Tentativa de registro para', name);
    await networkDelay(1000);

    if (!name || !password) {
        throw new Error('Nome e senha são obrigatórios.');
    }
     if (password.length < 4) {
        throw new Error('A senha deve ter pelo menos 4 caracteres.');
    }

    const users = getUsers();
    const existingUser = users.find(u => u.username.toLowerCase() === name.toLowerCase());

    if (existingUser) {
        throw new Error('Este nome de usuário já está em uso.');
    }

    const newUser: UserCredentials = {
        username: name,
        passwordHash: password, // NÃO é um hash real para esta simulação
    };
    
    // Adiciona o novo usuário à lista existente e salva no localStorage
    const updatedUsers = [...users, newUser];
    saveUsers(updatedUsers);
    
    const newProfile: Profile = {
      id: `user_${Date.now()}`,
      fullName: name,
      email: `${name.replace(/\s+/g, '.').toLowerCase()}@example.com`,
      avatarUrl: `https://i.pravatar.cc/150?u=${name}`
    };
    
    console.log('AuthService: Registro bem-sucedido');
    return { user: newProfile };
};


export const login = async (name: string, password: string): Promise<{ user: Profile }> => {
  console.log('AuthService: Tentativa de login para', name);
  
  await networkDelay(1000);

  if (!name || !password) {
    throw new Error('Nome e senha são obrigatórios.');
  }
  
  const users = getUsers();
  const user = users.find(u => u.username.toLowerCase() === name.toLowerCase());

  if (!user || user.passwordHash !== password) {
      throw new Error("Nome de usuário ou senha inválidos.");
  }

  // Em um app real, você receberia os dados do usuário do backend.
  const userProfile: Profile = {
      id: `user_${user.username}`,
      fullName: user.username,
      email: `${user.username.replace(/\s+/g, '.').toLowerCase()}@example.com`,
      avatarUrl: `https://i.pravatar.cc/150?u=${user.username}`
  };

  console.log('AuthService: Login bem-sucedido');
  return { user: userProfile };
};

export const forgotPassword = async (name: string): Promise<string> => {
    console.log('AuthService: Solicitação de esquecimento de senha para', name);
    await networkDelay(1000);
    
    const users = getUsers();
    const user = users.find(u => u.username.toLowerCase() === name.toLowerCase());
    
    if (!user) {
        throw new Error("Nenhum usuário encontrado com este nome.");
    }
    
    // Simulação de recuperação
    return `Um link de recuperação foi enviado para o e-mail associado a ${name}.`;
}