/** O que uma pessoa pode ver do perfil de outra (sem Firebase, para os testes). */

const COMMON = ['accountType', 'name', 'photo', 'photoURL', 'city', 'aboutMe'];
const BY_TYPE: Record<string, string[]> = {
  student: ['studentType', 'country', 'university', 'course', 'nationality'],
  landlord: ['landlordType', 'companyName'],
};

/**
 * Lista do que sai, e não do que se esconde: um campo novo em `users` fica privado
 * até alguém o acrescentar aqui. Nunca o email, o telemóvel nem o NIF.
 */
export function publicProfile(user: Record<string, unknown>): Record<string, unknown> {
  const fields = [...COMMON, ...(BY_TYPE[String(user.accountType)] ?? [])];
  return Object.fromEntries(
    fields.filter((f) => user[f] !== undefined && user[f] !== null).map((f) => [f, user[f]]),
  );
}
