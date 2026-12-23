import AsyncStorage from "@react-native-async-storage/async-storage";

export type SupportedLanguage = "pt-BR" | "en-US";

export const LANGUAGE_STORAGE_KEY = "@privadin:language";

const portugues = {
  subtitle: "O app definitivo da cagada remunerada",
  latchFree: "Livre",
  latchBusy: "Ocupado",
  tabSignIn: "Entrar",
  tabRegister: "Criar conta",
  labelName: "Apelido",
  hintName: "É como os colegas vão ver você.",
  labelEmail: "E-mail",
  labelPassword: "Senha",
  hintPassword: "Pelo menos 6 caracteres.",
  showPassword: "Mostrar senha",
  hidePassword: "Esconder senha",
  codesSignIn: "Tenho um código de liga",
  codesRegister: "Tenho código de liga ou de convite",
  labelGroupCode: "Código da liga",
  groupCodeHint: "Recebeu um da equipe? Você já entra nela.",
  labelInviteCode: "Código de convite",
  inviteCodeHint: "Vale 100 poopcoins quando você confirmar o e-mail.",
  termsLabel: "Li e aceito os termos de uso",
  termsRead: "Ler os termos",
  termsTitle: "Termos de uso",
  termsVersion: "Versão",
  termsAccept: "Aceitar os termos",
  termsClose: "Agora não",
  btnSignIn: "Acessar o trono",
  btnSigningIn: "Abrindo o trono",
  btnRegister: "Criar conta",
  btnRegistering: "Criando a conta",
  signInInstead: "Entrar com este e-mail",
  otherLanguage: "English",
  otherLanguageLabel: "Switch to English",
  footerSecurity: "Seus dados e cagadas permanecem confidenciais.",
  forgotPassword: "Esqueci a senha",
  resetIntro: "Você recebe um link por e-mail para criar uma senha nova.",
  resetSend: "Enviar link",
  resetSending: "Enviando",
  resetSentTitle: "Confira o seu e-mail",
  resetSent: "Se {email} tiver uma conta, o link chega em alguns minutos. Olhe também o spam.",
  resetBack: "Voltar para entrar",
  resetOther: "Enviar para outro e-mail",
  resetInstead: "Esqueci a atual, quero o link por e-mail",
  changeInstead: "Sei a senha atual e quero trocar",
  changeTitle: "Trocar a senha",
  labelCurrentPassword: "Senha atual",
  labelNewPassword: "Senha nova",
  labelRepeatPassword: "Repita a senha nova",
  change: "Trocar senha",
  changing: "Trocando",
  changeDone: "Senha trocada. Entre com a senha nova.",
  errEmailRequired: "Escreva o seu e-mail.",
  errEmailInvalid: "Confira o e-mail: falta o @ ou o final, como .com.br.",
  errPasswordRequired: "Escreva a senha.",
  errPasswordMin: "A senha tem pelo menos 6 caracteres.",
  errPasswordSame: "Escolha uma senha diferente da atual.",
  errPasswordRepeat: "Está diferente da senha nova.",
  errNameRequired: "Escreva um apelido.",
  errNameMin: "O apelido precisa de pelo menos 3 caracteres.",
  errNameTaken: "Este apelido já é de outra pessoa. Escolha outro.",
  errMustAcceptTerms: "Falta aceitar os termos.",
  errWrongCredentials: "E-mail ou senha incorretos.",
  errEmailInUse: "Este e-mail já tem uma conta.",
  errUserNotFound: "Nenhuma conta usa este e-mail.",
  errDisabled: "Esta conta foi desativada por um administrador.",
  errTooManyRequests: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
  errNetwork: "Sem conexão. Confira a internet e tente de novo.",
  errSignIn: "O trono não abriu. Confira a conexão e tente de novo.",
  errRegister: "A conta não foi criada. Confira a conexão e tente de novo.",
  errReset: "O e-mail não foi enviado. Confira a conexão e tente de novo.",
  errChange: "A senha não mudou. Confira a conexão e tente de novo.",
};

export type ChaveTexto = keyof typeof portugues;

const ingles: Record<ChaveTexto, string> = {
  subtitle: "The ultimate paid bathroom break app",
  latchFree: "Vacant",
  latchBusy: "Occupied",
  tabSignIn: "Sign in",
  tabRegister: "Create account",
  labelName: "Nickname",
  hintName: "This is how your coworkers will see you.",
  labelEmail: "Email",
  labelPassword: "Password",
  hintPassword: "At least 6 characters.",
  showPassword: "Show password",
  hidePassword: "Hide password",
  codesSignIn: "I have a league code",
  codesRegister: "I have a league or invite code",
  labelGroupCode: "League code",
  groupCodeHint: "Got one from your team? You'll join it right away.",
  labelInviteCode: "Invite code",
  inviteCodeHint: "Worth 100 poopcoins once you confirm your email.",
  termsLabel: "I have read and accept the terms of use",
  termsRead: "Read the terms",
  termsTitle: "Terms of use",
  termsVersion: "Version",
  termsAccept: "Accept the terms",
  termsClose: "Not now",
  btnSignIn: "Access the throne",
  btnSigningIn: "Opening the throne",
  btnRegister: "Create account",
  btnRegistering: "Creating your account",
  signInInstead: "Sign in with this email",
  otherLanguage: "Português",
  otherLanguageLabel: "Mudar para português",
  footerSecurity: "Your data and logs remain strictly confidential.",
  forgotPassword: "Forgot password",
  resetIntro: "We'll email you a link to create a new password.",
  resetSend: "Send link",
  resetSending: "Sending",
  resetSentTitle: "Check your email",
  resetSent: "If {email} has an account, the link arrives in a few minutes. Check your spam folder too.",
  resetBack: "Back to sign in",
  resetOther: "Send to another email",
  resetInstead: "I forgot it, email me the link",
  changeInstead: "I know my password and want to change it",
  changeTitle: "Change password",
  labelCurrentPassword: "Current password",
  labelNewPassword: "New password",
  labelRepeatPassword: "Repeat new password",
  change: "Change password",
  changing: "Changing",
  changeDone: "Password changed. Sign in with the new one.",
  errEmailRequired: "Enter your email.",
  errEmailInvalid: "Check the email: the @ or the ending, like .com, is missing.",
  errPasswordRequired: "Enter the password.",
  errPasswordMin: "The password has at least 6 characters.",
  errPasswordSame: "Choose a password different from the current one.",
  errPasswordRepeat: "This doesn't match the new password.",
  errNameRequired: "Enter a nickname.",
  errNameMin: "The nickname needs at least 3 characters.",
  errNameTaken: "Someone already uses this nickname. Choose another one.",
  errMustAcceptTerms: "You still need to accept the terms.",
  errWrongCredentials: "Incorrect email or password.",
  errEmailInUse: "This email already has an account.",
  errUserNotFound: "No account uses this email.",
  errDisabled: "An administrator has disabled this account.",
  errTooManyRequests: "Too many attempts in a row. Wait a few minutes and try again.",
  errNetwork: "You're offline. Check your connection and try again.",
  errSignIn: "The throne didn't open. Check your connection and try again.",
  errRegister: "The account wasn't created. Check your connection and try again.",
  errReset: "The email wasn't sent. Check your connection and try again.",
  errChange: "The password didn't change. Check your connection and try again.",
};

export const translations = { "pt-BR": portugues, "en-US": ingles };

export async function getPersistedLanguage(): Promise<SupportedLanguage> {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === "en-US" || saved === "pt-BR") {
      return saved;
    }
  } catch (err) {
    console.warn("Error reading language preference:", err);
  }
  return "pt-BR";
}

export async function persistLanguage(lang: SupportedLanguage): Promise<void> {
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch (err) {
    console.warn("Error persisting language preference:", err);
  }
}
