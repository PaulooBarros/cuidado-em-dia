import { createAuthClient } from "better-auth/react";
export const conta = createAuthClient();

const MENSAGEM: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha incorretos.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail. Entre com ela.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail. Entre com ela.",
  PASSWORD_TOO_SHORT: "A senha precisa ter pelo menos 10 caracteres.",
  INVALID_PASSWORD: "Senha incorreta.",
  INVALID_EMAIL: "Confira o e-mail.",
};
export const mensagemConta = (e: { code?: string; message?: string; status?: number }) =>
  (e.code && MENSAGEM[e.code]) ?? (e.status === 429 ? "Muitas tentativas. Espere um minuto e tente de novo."
    : e.status === 400 && /responsável/.test(e.message ?? "") ? e.message! : "Não foi possível continuar. Verifique a internet e tente de novo.");
