/**
 * Textos em inglês. A chave é o texto em português escrito no código, com os
 * mesmos `{{dados}}`. `i18n.test.ts` falha se faltar algum.
 */
export const en: Record<string, string> = {
  // app/(auth)/account-type.tsx
  'O NIF deve ter 9 dígitos': 'The tax number (NIF) must have 9 digits',
  'Não foi possível criar o perfil': "Couldn't create your profile",
  'Quem és?': 'Who are you?',
  'Escolhe o teu perfil para personalizarmos a tua conta.':
    'Choose your profile so we can personalise your account.',
  'Sou estudante': "I'm a student",
  'Procuro quarto para arrendar': "I'm looking for a room to rent",
  'Sou senhorio': "I'm a landlord",
  'Tenho quartos para arrendar': 'I have rooms to rent',
  Continuar: 'Continue',
  Concluir: 'Finish',
  'Tipo de senhorio': 'Type of landlord',
  'Arrendas os teus próprios quartos ou geres imóveis?':
    'Do you rent out your own rooms or manage properties?',
  'Em nome individual': 'Private landlord',
  'Arrendo quartos a título pessoal': 'I rent out my own rooms',
  'Gestor de imóveis': 'Property manager',
  'Giro imóveis para terceiros': 'I manage properties for others',
  'Nome da empresa': 'Company name',
  'ex: Agyliza Imobiliária, Lda.': 'e.g. Agyliza Properties, Ltd.',
  NIF: 'Tax number (NIF)',
  'ex: 123456789': 'e.g. 123456789',
  'Terminar sessão': 'Log out',
  // app/(auth)/forgot-password.tsx
  'Introduza um email válido': 'Enter a valid email',
  'Não foi possível enviar': "Couldn't send",
  'Recuperar palavra-passe': 'Reset password',
  'Indique o seu email e enviaremos um link para repor a palavra-passe.':
    "Enter your email and we'll send you a link to reset your password.",
  'ex: nome@email.pt': 'e.g. name@email.com',
  'Enviar email de recuperação': 'Send reset email',
  // app/(auth)/login.tsx
  'Não foi possível entrar': "Couldn't log in",
  Voltar: 'Back',
  Entrar: 'Log in',
  'Palavra-passe': 'Password',
  'Lembrar-me': 'Remember me',
  'Esqueceu-se da palavra-passe?': 'Forgot your password?',
  'Não tem conta?': "Don't have an account?",
  'Criar conta': 'Create account',
  // app/(auth)/register.tsx
  Estudante: 'Student',
  Senhorio: 'Landlord',
  'Não foi possível criar a conta': "Couldn't create the account",
  'Passo {{step}} de 3': 'Step {{step}} of 3',
  Alterar: 'Change',
  'Nome completo': 'Full name',
  'ex: João Silva': 'e.g. John Smith',
  'Confirmar palavra-passe': 'Confirm password',
  'Li e aceito os': 'I have read and accept the',
  'Termos de Uso': 'Terms of Use',
  'e a': 'and the',
  'Política de Privacidade': 'Privacy Policy',
  'Já tenho conta?': 'Already have an account?',
  // app/(auth)/verify-email.tsx
  'Email ainda não confirmado': 'Email not confirmed yet',
  'Abra o link que lhe enviámos e volte aqui. Veja também na pasta de spam.':
    'Open the link we sent you, then come back here. Check your spam folder too.',
  Entendi: 'Got it',
  'Não foi possível verificar o email': "Couldn't check your email",
  'Não foi possível confirmar': "Couldn't confirm",
  'Email enviado': 'Email sent',
  'Não foi possível enviar o email': "Couldn't send the email",
  'Confirme o seu email': 'Confirm your email',
  'Para usar a sua conta, abra o link que enviámos para:':
    'To use your account, open the link we sent to:',
  'Chega em poucos minutos. Se não o vir, procure "Agilyza" no spam e marque como "Não é spam".':
    'It arrives within a few minutes. If you can\'t see it, look for "Agilyza" in spam and mark it as "Not spam".',
  'Já confirmei': "I've confirmed",
  'Confirmar com Google': 'Confirm with Google',
  'Reenviar email ({{wait}} s)': 'Resend email ({{wait}} s)',
  'Reenviar email': 'Resend email',
  'Usar outro email ou sair': 'Use another email or log out',
  // app/(tabs)/index.tsx
  'Os seus matches': 'Your matches',
  'Ver todos': 'See all',
  'Veja os quartos mais perto de si': 'See the rooms closest to you',
  'Permita o acesso à localização ou indique a sua cidade no perfil.':
    'Allow access to your location or add your city to your profile.',
  'Permitir localização': 'Allow location',
  Recentes: 'Recent',
  'Sem quartos deste tipo': 'No rooms of this type',
  'Experimente outro tipo de quarto.': 'Try another type of room.',
  'Ainda não há quartos disponíveis': 'No rooms available yet',
  'Volte mais tarde: novos quartos são publicados todos os dias.':
    'Check back later: new rooms are added every day.',
  'Não foi possível carregar mais quartos.': "Couldn't load more rooms.",
  'Tentar de novo': 'Try again',
  // app/(tabs)/messages.tsx
  Conversa: 'Conversation',
  Mensagens: 'Messages',
  Pesquisar: 'Search',
  'Ainda não tem conversas': 'No conversations yet',
  'As conversas com estudantes interessados nos seus quartos aparecem aqui.':
    'Conversations with students interested in your rooms appear here.',
  'Fale com um senhorio a partir de um quarto.': "Message a landlord from a room's page.",
  'Ver propostas': 'See requests',
  'Procurar quartos': 'Find rooms',
  'Sem resultados': 'No results',
  'Não há conversas que correspondam à pesquisa.': 'No conversations match your search.',
  // app/(tabs)/my-rooms.tsx
  Todos: 'All',
  Disponíveis: 'Available',
  Pausados: 'Paused',
  Arrendados: 'Rented',
  '1 estudante interessado': '1 interested student',
  '{{waiting}} estudantes interessados': '{{waiting}} interested students',
  'Quarto pausado': 'Room paused',
  'Quarto reativado': 'Room active again',
  'Não foi possível atualizar o quarto': "Couldn't update the room",
  'Marcar como arrendado': 'Mark as rented',
  'Quarto marcado como arrendado': 'Room marked as rented',
  'Apagar quarto?': 'Delete room?',
  'Esta ação é permanente e não pode ser revertida.': "This is permanent and can't be undone.",
  Apagar: 'Delete',
  'Quarto apagado': 'Room deleted',
  'Não foi possível apagar o quarto': "Couldn't delete the room",
  'Os meus quartos': 'My rooms',
  'Publicar quarto': 'List a room',
  'Filtrar por estado': 'Filter by status',
  'Ainda não publicou quartos': "You haven't listed any rooms yet",
  'Publique o seu primeiro quarto para começar a receber propostas de estudantes.':
    'List your first room to start receiving requests from students.',
  'Publicar o primeiro quarto': 'List your first room',
  'Não há quartos que correspondam ao filtro.': 'No rooms match this filter.',
  'Ver anúncio': 'View listing',
  Editar: 'Edit',
  Pausar: 'Pause',
  Reativar: 'Reactivate',
  // app/(tabs)/profile.tsx
  'Senhorio · {{unit}}': 'Landlord · {{unit}}',
  'Terminar sessão?': 'Log out?',
  'Para ver mensagens e propostas, terá de voltar a entrar.':
    "You'll need to log in again to see your messages and requests.",
  'Não foi possível terminar a sessão': "Couldn't log out",
  Contacto: 'Contact',
  'Escreva-nos para {{CONTACT_EMAIL}}.': 'Write to us at {{CONTACT_EMAIL}}.',
  Desbloquear: 'Unblock',
  'Utilizador desbloqueado': 'User unblocked',
  'Não foi possível desbloquear': "Couldn't unblock",
  Perfil: 'Profile',
  'Editar perfil': 'Edit profile',
  'Propostas de reserva': 'Booking requests',
  Notificações: 'Notifications',
  'Avisos de novas mensagens': 'Alerts for new messages',
  'Propostas e matches': 'Requests and matches',
  'Avisos de propostas, visitas e matches': 'Alerts for requests, viewings and matches',
  Conta: 'Account',
  'Utilizadores bloqueados': 'Blocked users',
  'Apagar conta': 'Delete account',
  Sobre: 'About',
  'Política de Cookies': 'Cookie Policy',
  'Versão {{version}}': 'Version {{version}}',
  'Dev · diálogos e skeletons': 'Dev · dialogs and skeletons',
  // app/(tabs)/requests.tsx
  Pendentes: 'Pending',
  Aceites: 'Accepted',
  Recusadas: 'Declined',
  'Sem propostas pendentes': 'No pending requests',
  'As novas propostas aparecem aqui.': 'New requests appear here.',
  'Sem propostas aceites': 'No accepted requests',
  'As propostas que aceitar aparecem aqui.': 'Requests you accept appear here.',
  'Sem propostas recusadas': 'No declined requests',
  'As propostas que recusar aparecem aqui.': 'Requests you decline appear here.',
  'Entrada a {{moveInDate}} · {{durationMonths}} {{unit}}':
    'Moving in {{moveInDate}} · {{durationMonths}} {{unit}}',
  mês: 'month',
  meses: 'months',
  'Motivo: {{declineReason}}': 'Reason: {{declineReason}}',
  'Aceitar e marcar visita': 'Accept and book viewing',
  Recusar: 'Decline',
  Conversar: 'Message',
  'Não foi possível abrir a conversa': "Couldn't open the conversation",
  'Proposta recusada': 'Request declined',
  'O estudante foi notificado na conversa.': 'The student was notified in the conversation.',
  'Não foi possível recusar': "Couldn't decline",
  'Recusar proposta?': 'Decline request?',
  'Pode indicar o motivo ao estudante (opcional).': 'You can give the student a reason (optional).',
  'Motivo da recusa (opcional)': 'Reason for declining (optional)',
  'Ainda não recebeu propostas': 'No requests yet',
  'As propostas dos estudantes interessados nos seus quartos vão aparecer aqui.':
    'Requests from students interested in your rooms will appear here.',
  'Ver os meus quartos': 'See my rooms',
  // app/(tabs)/saved.tsx
  Indisponível: 'Unavailable',
  'Este quarto já não está disponível.': 'This room is no longer available.',
  Remover: 'Remove',
  'Removido dos guardados': 'Removed from saved',
  'Não foi possível remover': "Couldn't remove",
  Guardados: 'Saved',
  'Ainda não guardaste quartos': "You haven't saved any rooms yet",
  'Toca no coração de um quarto para o guardares aqui.': 'Tap the heart on a room to save it here.',
  'Explorar quartos': 'Explore rooms',
  // app/+not-found.tsx
  'Página não encontrada': 'Page not found',
  'Este link já não existe ou está incorreto.': 'This link no longer exists or is incorrect.',
  'Voltar ao início': 'Back to home',
  // app/booking/[roomId].tsx
  'Proposta enviada': 'Request sent',
  'Não foi possível enviar a proposta': "Couldn't send the request",
  'Quarto não encontrado': 'Room not found',
  'Este quarto é seu': 'This is your room',
  'Só estudantes podem enviar propostas': 'Only students can send requests',
  'Não pode enviar uma proposta para o seu próprio quarto.':
    "You can't send a request for your own room.",
  'Esta conta é de senhorio. Para enviar uma proposta precisa de uma conta de estudante.':
    'This is a landlord account. You need a student account to send a request.',
  'Já enviou uma proposta para este quarto': "You've already sent a request for this room",
  'Indicou a entrada a {{moveInDate}}. Para escolher outra data, cancele esta em "Propostas de reserva" e envie uma nova.':
    'You chose to move in on {{moveInDate}}. To pick another date, cancel this one in "Booking requests" and send a new one.',
  'Proposta de reserva': 'Booking request',
  'O perfil que o senhorio vai ver': 'The profile the landlord will see',
  'Com a universidade, o curso e uma apresentação, o senhorio fica a conhecê-lo melhor.':
    'With your university, course and a short introduction, the landlord gets to know you better.',
  'Data de entrada': 'Move-in date',
  Duração: 'Length of stay',
  '{{m}} meses': '{{m}} months',
  'Datas já reservadas': 'Dates already booked',
  'Estas datas chocam com uma reserva ({{start}} – {{end}}). A primeira data livre para {{durationMonths}} {{unit}} é {{suggestion}}.':
    'These dates clash with a booking ({{start}} – {{end}}). The first free date for {{durationMonths}} {{unit}} is {{suggestion}}.',
  'Entrar a {{suggestion}}': 'Move in on {{suggestion}}',
  Telemóvel: 'Mobile phone',
  'Mensagem para o senhorio': 'Message to the landlord',
  'Escreva aqui...': 'Write here...',
  'Enviar proposta': 'Send request',
  // app/conversations/[id].tsx
  'Ver perfil': 'View profile',
  'Ver perfil de {{name}}': "View {{name}}'s profile",
  'Falhou — tocar para reenviar': 'Failed — tap to resend',
  Lida: 'Read',
  Enviada: 'Sent',
  'Bloquear utilizador?': 'Block user?',
  'Deixará de ver as mensagens deste utilizador e não poderão voltar a falar.':
    "You'll no longer see messages from this user and you won't be able to talk again.",
  Bloquear: 'Block',
  'Utilizador bloqueado': 'User blocked',
  'Não foi possível bloquear': "Couldn't block",
  'Utilizador bloqueado. Desbloqueie-o no Perfil para voltar a falar.':
    'User blocked. Unblock them in your Profile to talk again.',
  'Escreva uma mensagem...': 'Write a message...',
  Enviar: 'Send',
  'Denunciar utilizador': 'Report user',
  'Bloquear utilizador': 'Block user',
  // app/email-action.tsx
  'Email confirmado': 'Email confirmed',
  'A sua conta está ativa. Já pode usar a Agilyza.':
    'Your account is active. You can start using Agilyza.',
  'Email alterado': 'Email changed',
  'A partir de agora entra na Agilyza com o novo email.':
    'From now on, log in to Agilyza with your new email.',
  'Email reposto': 'Email restored',
  'A conta voltou a usar este email. Se não foi você que o mudou, escolha uma nova palavra-passe.':
    "The account is using this email again. If you didn't change it, choose a new password.",
  'A confirmar…': 'Confirming…',
  'Não foi possível abrir o link': "Couldn't open the link",
  'Palavra-passe alterada': 'Password changed',
  'Já pode entrar com a nova palavra-passe.': 'You can now log in with your new password.',
  'Não foi possível guardar': "Couldn't save",
  'A abrir o link…': 'Opening the link…',
  'Nova palavra-passe': 'New password',
  'Escolha uma nova palavra-passe para': 'Choose a new password for',
  'Guardar palavra-passe': 'Save password',
  'Link inválido': 'Invalid link',
  'Este link expirou ou já foi usado. Peça um novo na app.':
    'This link has expired or was already used. Request a new one in the app.',
  // app/map.tsx
  'A carregar quartos…': 'Loading rooms…',
  '{{length}} {{unit}} no mapa': '{{length}} {{unit}} on the map',
  quarto: 'room',
  quartos: 'rooms',
  'Sem quartos no mapa': 'No rooms on the map',
  'Este quarto não tem a zona marcada no mapa.': "This room's area isn't marked on the map.",
  'Nenhum quarto desta pesquisa tem a zona marcada no mapa.':
    'None of the rooms in this search have their area marked on the map.',
  // app/match/[roomId].tsx
  'Abrir conversa': 'Open conversation',
  'Se o estudante também tiver interesse, é um match e recebe uma notificação.':
    "If the student is interested too, it's a match and you'll get a notification.",
  'Também tenho interesse': "I'm interested too",
  'Não foi possível carregar': "Couldn't load",
  'Quando um estudante mostrar interesse, recebe uma notificação.':
    "When a student shows interest, you'll get a notification.",
  'Para "{{title}}"': 'For "{{title}}"',
  // app/match/index.tsx
  Convites: 'Invites',
  'Com interesse': 'Interested',
  'Não há quartos que correspondam à pesquisa.': 'No rooms match your search.',
  // app/my-bookings.tsx
  Todas: 'All',
  Canceladas: 'Cancelled',
  Reservado: 'Booked',
  Pendente: 'Pending',
  'Proposta aceite': 'Request accepted',
  Recusada: 'Declined',
  Cancelada: 'Cancelled',
  'Visita: {{visitAt}}': 'Viewing: {{visitAt}}',
  'Cancelar proposta': 'Cancel request',
  'Cancelar proposta?': 'Cancel request?',
  'O senhorio já aceitou a sua proposta e será avisado de que desistiu.':
    "The landlord has already accepted your request and will be told you've withdrawn.",
  'O senhorio deixa de contar consigo. Depois pode enviar uma nova proposta, com outra data.':
    'The landlord will no longer expect you. You can send a new request later with another date.',
  'Proposta cancelada': 'Request cancelled',
  'Não foi possível cancelar': "Couldn't cancel",
  'Ainda não enviou propostas': "You haven't sent any requests yet",
  'Explore os quartos disponíveis e envie uma proposta ao senhorio.':
    'Explore the available rooms and send a request to the landlord.',
  'Não há propostas que correspondam à pesquisa.': 'No requests match your search.',
  // app/notifications.tsx
  'Não foi possível marcar como lidas': "Couldn't mark as read",
  'Marcar todas como lidas': 'Mark all as read',
  'Sem notificações': 'No notifications',
  'Os avisos da Agilyza e das suas propostas aparecem aqui.':
    'News from Agilyza and updates on your requests appear here.',
  // app/preferences.tsx
  'WC privativo': 'Private bathroom',
  'Despesas incluídas': 'Bills included',
  Mobilado: 'Furnished',
  Cidade: 'City',
  'ex: Lisboa': 'e.g. Lisboa',
  Guardar: 'Save',
  // app/profile/[uid].tsx
  'Esta conta já não existe.': 'This account no longer exists.',
  Empresa: 'Company',
  'Esta pessoa ainda não preencheu mais dados do perfil.':
    "This person hasn't added more details to their profile yet.",

  // app/profile/edit.tsx
  'Perfil não encontrado': 'Profile not found',
  'Complete o seu registo antes de editar o perfil.':
    'Finish signing up before editing your profile.',
  'Descartar alterações?': 'Discard changes?',
  'As alterações que não guardou serão perdidas.': "Changes you haven't saved will be lost.",
  Descartar: 'Discard',
  'Sessão terminada. Entre de novo para mudar a foto.':
    "You've been logged out. Log in again to change your photo.",
  'Não foi possível enviar a foto': "Couldn't upload the photo",
  'Perfil atualizado': 'Profile updated',
  'Não foi possível guardar o perfil': "Couldn't save your profile",
  'Alterar foto': 'Change photo',
  'Adicionar foto': 'Add photo',
  'Remover foto': 'Remove photo',
  Nome: 'Name',
  Universidade: 'University',
  'ex: Universidade de Lisboa': 'e.g. University of Lisbon',
  Curso: 'Course',
  'ex: Engenharia Informática': 'e.g. Computer Engineering',
  Nacionalidade: 'Nationality',
  'ex: Brasileira': 'e.g. Brazilian',
  'Sobre mim': 'About me',
  'Conte um pouco sobre si…': 'Tell us a little about yourself…',
  'A enviar foto…': 'Uploading photo…',
  'Foto de perfil': 'Profile photo',
  // app/publish/index.tsx
  'Só contas de senhorio podem publicar quartos': 'Only landlord accounts can list rooms',
  'A sua conta não é de senhorio. Se quiser publicar um quarto, crie uma conta de senhorio.':
    "Your account isn't a landlord account. To list a room, create a landlord account.",
  'Localização desligada no iPhone': 'Location is turned off on this iPhone',
  'Sem acesso à localização': 'No access to your location',
  'Não foi possível obter a localização': "Couldn't get your location",
  'Descartar rascunho?': 'Discard draft?',
  'Vai perder as alterações que ainda não publicou.':
    "You'll lose the changes you haven't published yet.",
  'A guardar alterações…': 'Saving changes…',
  'A publicar quarto…': 'Publishing room…',
  'A enviar fotos…': 'Uploading photos…',
  'Cancelar envio': 'Cancel upload',
  'A guardar o anúncio…': 'Saving the listing…',
  'Quarto atualizado': 'Room updated',
  'Quarto publicado': 'Room published',
  'As alterações ao seu anúncio já estão visíveis.': 'The changes to your listing are now visible.',
  'O seu anúncio já está visível na pesquisa.': 'Your listing now appears in searches.',
  'Envio cancelado': 'Upload cancelled',
  'As fotos já enviadas ficam guardadas no rascunho.':
    'The photos already uploaded are kept in the draft.',
  'Não foi possível publicar': "Couldn't publish",
  'Este quarto pode já não existir ou não lhe pertence.':
    "This room may no longer exist or isn't yours.",
  'Passo {{step}} de {{TOTAL_STEPS}}': 'Step {{step}} of {{TOTAL_STEPS}}',
  'Descartar rascunho': 'Discard draft',
  'Guardar alterações': 'Save changes',
  Publicar: 'Publish',
  // app/requests/[id].tsx
  'Proposta não encontrada': 'Request not found',
  'Estadia pretendida': 'Requested stay',
  'Proposta enviada a': 'Request sent on',
  Decisão: 'Decision',
  'Proposta cancelada pelo estudante': 'Request cancelled by the student',
  'a {{date}}': 'on {{date}}',
  Visita: 'Viewing',
  Aceitar: 'Accept',
  // app/reservation/[id].tsx
  'Esta proposta já não existe ou não pertence a esta conta.':
    "This request no longer exists or doesn't belong to this account.",
  // app/room/[id].tsx
  'Este quarto pode já não estar disponível.': 'This room may no longer be available.',
  'Detalhe do quarto': 'Room details',
  'Não mobilado': 'Unfurnished',
  'Despesas não incluídas': 'Bills not included',
  Proibições: 'Restrictions',
  'Outras condições': 'Other conditions',
  Descrição: 'Description',
  'Ver menos': 'See less',
  'Ver mais': 'See more',
  // app/search.tsx
  'Nenhum quarto encontrado': 'No rooms found',
  'Tente outra pesquisa ou limpe os filtros.': 'Try another search or clear the filters.',
  'Limpar filtros': 'Clear filters',
  '1 quarto': '1 room',
  '{{count}} quartos': '{{count}} rooms',
  'Não foi possível carregar mais.': "Couldn't load more.",
  'Pesquisar quartos': 'Search rooms',
  'Ver no mapa': 'View on map',
  // components/dialog/dialog.ts
  Cancelar: 'Cancel',
  'Abrir Definições': 'Open Settings',
  'Agora não': 'Not now',
  'Sem ligação': 'No connection',
  Fechar: 'Close',
  'Não foi possível concluir': "Couldn't complete",
  // components/feedback/LoadFailedNotice.tsx
  'Sem ligação à internet': 'No internet connection',
  'A tentar de novo…': 'Trying again…',
  // components/feedback/NetworkBanner.tsx
  'Ligação restabelecida': 'Back online',
  // components/menu/DropdownMenu.tsx
  'Fechar menu': 'Close menu',
  // components/navigation/TabBar.tsx
  Início: 'Home',
  Propostas: 'Requests',
  // components/sheet/LoginRequiredSheet.tsx
  'Inicia sessão para continuar': 'Log in to continue',
  // features/auth/apple.ts
  'Início de sessão com Apple cancelado': 'Apple sign-in cancelled',
  'A Apple não devolveu um token de sessão. Tente de novo':
    "Apple didn't return a session token. Try again",
  'Sessão necessária': 'You need to log in',
  // features/auth/auth-dialogs.ts
  'Repor palavra-passe': 'Reset password',
  'Email ou palavra-passe incorretos': 'Incorrect email or password',
  'Confirme os dados e tente de novo. Se não se lembra, pode escolher uma nova.':
    "Check your details and try again. If you can't remember your password, you can choose a new one.",
  'Demasiadas tentativas': 'Too many attempts',
  'Por segurança, aguarde alguns minutos antes de tentar de novo.':
    'For security, wait a few minutes before trying again.',
  'Este email já tem conta': 'This email already has an account',
  'Entre com a sua palavra-passe ou use outro email para criar uma conta nova.':
    'Log in with your password or use another email to create a new account.',
  'Usar outro email': 'Use another email',
  'Entre com outro método': 'Log in another way',
  'Já existe uma conta com este email. Entre como da primeira vez.':
    "There's already an account with this email. Log in the same way as the first time.",
  'Palavra-passe fraca': 'Weak password',
  'Use pelo menos 8 caracteres e 1 número.': 'Use at least 8 characters and 1 number.',
  'Escolher outra': 'Choose another',
  'Email inválido': 'Invalid email',
  'Confirme se o email está bem escrito.': 'Check that the email is spelled correctly.',
  Corrigir: 'Fix it',
  'Link expirado ou já usado': 'Link expired or already used',
  'Este link já não é válido. Peça um novo e abra-o logo que o receber.':
    'This link is no longer valid. Request a new one and open it as soon as you get it.',
  'Conta desativada': 'Account disabled',
  'Não é possível entrar com esta conta. Se acha que é um engano, contacte-nos.':
    "You can't log in with this account. If you think this is a mistake, contact us.",
  'Veja o seu email': 'Check your email',
  'Se este email tiver conta, recebe um link para escolher uma nova palavra-passe. Veja também no spam.':
    "If this email has an account, you'll get a link to choose a new password. Check your spam too.",
  'Voltar a entrar': 'Back to log in',
  // features/auth/components/social-auth.tsx
  'Ou continue com': 'Or continue with',
  'Continuar com Google': 'Continue with Google',
  // features/auth/email-sender.ts
  'Demasiados pedidos': 'Too many requests',
  // features/auth/errors.ts
  'Ocorreu um erro. Tente novamente': 'Something went wrong. Try again',
  'Este email já se encontra registado': 'This email is already registered',
  'A palavra-passe é demasiado fraca. Use pelo menos 6 caracteres':
    'The password is too weak. Use at least 6 characters',
  'Demasiadas tentativas. Tente novamente mais tarde': 'Too many attempts. Try again later',
  'Esta conta foi desativada': 'This account has been disabled',
  'Sem ligação à internet. Verifique a sua ligação e tente de novo':
    'No internet connection. Check your connection and try again',
  'Início de sessão com Google cancelado': 'Google sign-in cancelled',
  'Já existe uma conta com este email. Entre com outro método':
    "There's already an account with this email. Log in another way",
  'Este método de início de sessão não está disponível': "This sign-in method isn't available",
  'Não foi possível entrar com a Apple. Confirme que tem sessão iniciada no iCloud, nas Definições do iPhone':
    "Couldn't sign in with Apple. Make sure you're signed in to iCloud in your iPhone Settings",
  'Ocorreu um erro. Tente novamente ({{code}})': 'Something went wrong. Try again ({{code}})',
  // features/auth/google-signin.ts
  'Serviços do Google Play indisponíveis neste dispositivo':
    "Google Play services aren't available on this device",
  'Escolha a conta Google do email {{email}}': 'Choose the Google account for {{email}}',
  // features/auth/google-signin.web.ts
  'Confirme com a Google na app do telemóvel': 'Confirm with Google in the mobile app',
  'Não foi possível confirmar a conta Google': "Couldn't confirm the Google account",
  // features/auth/hooks.ts
  'A sua conta foi criada, mas não foi possível guardar o perfil. Escolha o tipo de conta para concluir.':
    "Your account was created, but we couldn't save your profile. Choose the account type to finish.",
  // features/auth/schemas.ts
  'A palavra-passe deve ter pelo menos 8 caracteres':
    'The password must have at least 8 characters',
  'O nome deve ter pelo menos 2 caracteres': 'The name must have at least 2 characters',
  'A palavra-passe deve conter pelo menos 1 número': 'The password must contain at least 1 number',
  'Tem de aceitar os Termos de Uso e a Política de Privacidade':
    'You need to accept the Terms of Use and the Privacy Policy',
  'Selecione o tipo de senhorio': 'Select the type of landlord',
  'Indique o nome da empresa': 'Enter the company name',
  'As palavras-passe não coincidem': "The passwords don't match",
  // features/bookings/components/AcceptedBookingActions.tsx
  'Libertar estas datas?': 'Release these dates?',
  'Outros estudantes voltam a poder enviar propostas para estas datas.':
    'Other students will be able to send requests for these dates again.',
  'Libertar datas': 'Release dates',
  'Datas libertadas': 'Dates released',
  'Não foi possível libertar as datas': "Couldn't release the dates",
  'Marcar como disponível': 'Mark as available',
  'Quarto disponível': 'Room available',
  Arrendado: 'Rented',
  'Mudar visita': 'Change viewing',
  'Marcar visita': 'Book viewing',
  'Reabrir quarto': 'Reopen room',
  'Marcar arrendado': 'Mark rented',
  // features/bookings/components/VisitDialog.tsx
  'Já tem uma visita a esta hora com {{name}}, em {{title}}. Escolha outra hora.':
    'You already have a viewing at this time with {{name}}, at {{title}}. Choose another time.',
  'Visita marcada': 'Viewing booked',
  'Não foi possível aceitar': "Couldn't accept",
  'Não foi possível marcar a visita': "Couldn't book the viewing",
  'Aceitar proposta': 'Accept request',
  'Escolha quando {{name}} pode visitar {{title}}.': 'Choose when {{name}} can view {{title}}.',
  'Aceitar e enviar data': 'Accept and send date',
  'Enviar data': 'Send date',
  'Escolha uma data e hora no futuro.': 'Choose a date and time in the future.',
  // features/bookings/schemas.ts
  'Quarto inválido': 'Invalid room',
  'A data de entrada não pode ser no passado': "The move-in date can't be in the past",
  'Selecione uma duração válida': 'Select a valid length of stay',
  'Número inválido para o país escolhido': 'Invalid number for the chosen country',
  'A mensagem não pode ter mais de 500 caracteres':
    "The message can't have more than 500 characters",
  // functions/src/visits.ts
  'Esta proposta já não existe.': 'This request no longer exists.',
  'Esta proposta já não está ativa.': 'This request is no longer active.',
  'Já tem outra visita marcada para esse dia e hora.':
    'You already have another viewing booked for that day and time.',
  'O estudante já tem outra visita nesse dia e hora. Escolha outra hora.':
    'The student already has another viewing at that day and time. Choose another time.',
  'O senhorio retirou este quarto.': 'The landlord removed this room.',

  // features/conversations/api.ts
  'Não foi possível identificar o destinatário': "Couldn't identify the recipient",
  // features/favorites/components/FavoriteButton.tsx
  'Remover dos guardados': 'Remove from saved',
  'Guardar quarto': 'Save room',
  // features/favorites/hooks.tsx
  Guardado: 'Saved',
  'Para guardares quartos, precisas de ter conta.': 'You need an account to save rooms.',
  // features/match/api.ts
  'Ocorreu um erro. Tente de novo.': 'Something went wrong. Try again.',
  // features/match/components/MatchBadge.tsx
  'Convite recebido': 'Invite received',
  'Convite enviado': 'Invite sent',
  'Interesse enviado': 'Interest sent',
  'Tem interesse': 'Interested',
  // features/match/components/RoomMatchCard.tsx
  'O senhorio convidou-o': 'The landlord invited you',
  'O senhorio já sabe do seu interesse. Se também tiver, é um match e recebe uma notificação.':
    "The landlord knows you're interested. If they are too, it's a match and you'll get a notification.",
  'Retirar interesse': 'Withdraw interest',
  'Tenho interesse': "I'm interested",
  'Recusar convite': 'Decline invite',
  // features/match/schemas.ts
  'Indique a cidade': 'Enter the city',
  'Mínimo 50 €': 'Minimum €50',
  'Máximo 5000 €': 'Maximum €5000',
  // features/match/useRoomInterest.ts
  'É um match!': "It's a match!",
  'O senhorio também tem interesse em si. A conversa já está aberta.':
    'The landlord is interested in you too. The conversation is now open.',
  'Não foi possível enviar o interesse': "Couldn't send your interest",
  'O senhorio vê o seu primeiro nome, a foto e a universidade. Se também tiver interesse, é um match e a conversa abre logo.':
    "The landlord sees your first name, photo and university. If they're interested too, it's a match and the conversation opens straight away.",
  'Recusar convite?': 'Decline invite?',
  'Convite recusado': 'Invite declined',
  'Interesse retirado': 'Interest withdrawn',
  'Não foi possível guardar a resposta': "Couldn't save your answer",
  'O estudante também tem interesse no quarto. A conversa já está aberta.':
    'The student is interested in the room too. The conversation is now open.',
  'Não foi possível enviar o convite': "Couldn't send the invite",
  // features/media/PhotoSourceSheet.tsx
  'Tirar foto': 'Take photo',
  'Escolher da galeria': 'Choose from library',
  // features/media/pick-images.ts
  'Sem acesso à câmara': 'No access to the camera',
  'Ative o acesso à câmara para a Agyliza nas Definições e tente de novo.':
    'Allow camera access for Agyliza in Settings and try again.',
  'Sem acesso às fotos': 'No access to your photos',
  'Ative o acesso às fotos para a Agyliza nas Definições e tente de novo.':
    'Allow photo access for Agyliza in Settings and try again.',
  // features/notifications/components/NotificationRow.tsx
  'Mostra o texto completo': 'Shows the full text',
  // features/notifications/components/NotificationSetup.tsx
  'Receba avisos de mensagens e propostas': 'Get alerts for messages and requests',
  'Saiba logo quando chega uma mensagem ou há novidades numa proposta.':
    'Know right away when you get a message or there is news on a request.',
  'Ativar notificações': 'Turn on notifications',
  // features/notifications/configure.android.ts
  Avisos: 'Alerts',
  // features/notifications/inbox.ts
  'Ver resposta': 'See reply',
  'Ver estudantes': 'See students',
  'Ver quarto': 'See room',
  'Ver proposta': 'See request',
  Abrir: 'Open',
  // features/phone/PhoneField.tsx
  'País: {{name}}. Mudar país': 'Country: {{name}}. Change country',
  'Número de telemóvel': 'Mobile number',
  'País do telemóvel': 'Phone country',
  'Pesquisar país ou indicativo': 'Search country or dialling code',
  'Nenhum país encontrado.': 'No countries found.',
  // features/rooms/components/CategoryChips.tsx
  'Quarto individual': 'Single room',
  'Quarto duplo': 'Double room',
  Estúdio: 'Studio',
  // features/rooms/components/HomeHeader.tsx
  'Abrir perfil': 'Open profile',
  'Olá, {{firstName}}': 'Hi, {{firstName}}',
  'Olá!': 'Hi!',
  'Notificações, {{unread}} por ler': 'Notifications, {{unread}} unread',
  'Abrir menu': 'Open menu',
  // features/rooms/components/RecentRoomItem.tsx
  'Disponível a partir de {{availableFrom}}': 'Available from {{availableFrom}}',
  // features/rooms/components/RoomActionsFab.tsx
  'Fechar ações': 'Close actions',
  'Abrir ações': 'Open actions',
  '{{title}} — {{pricePerMonth}}/mês\n{{link}}': '{{title}} — {{pricePerMonth}}/month\n{{link}}',
  'Para contactares o senhorio, precisas de ter conta.':
    'You need an account to contact the landlord.',
  'Para enviares uma proposta, precisas de ter conta.': 'You need an account to send a request.',
  'Para denunciares, precisas de ter conta.': 'You need an account to report.',
  'Para bloqueares, precisas de ter conta.': 'You need an account to block.',
  'Bloquear senhorio?': 'Block landlord?',
  'Deixará de ver os quartos deste senhorio e não poderão trocar mensagens.':
    "You'll no longer see this landlord's rooms and you won't be able to exchange messages.",
  'Senhorio bloqueado': 'Landlord blocked',
  'Marcado como arrendado': 'Marked as rented',
  'Marcado como disponível': 'Marked as available',
  'Não foi possível apagar': "Couldn't delete",
  Partilhar: 'Share',
  'Bloquear senhorio': 'Block landlord',
  Denunciar: 'Report',
  'Ver a proposta': 'See the request',
  'Contactar senhorio': 'Contact landlord',
  // features/rooms/components/RoomAreaMap.tsx
  'Zona aproximada. A morada exata é combinada com o senhorio.':
    'Approximate area. The exact address is agreed with the landlord.',
  // features/rooms/components/RoomCard.tsx
  Disponível: 'Available',
  Pausado: 'Paused',
  // features/rooms/components/SectionTabs.tsx
  Destaques: 'Featured',
  'Perto de si': 'Near you',
  Recomendados: 'Recommended',
  // features/rooms/format.ts
  '{{currency}}/mês': '{{currency}}/month',
  'WC partilhado': 'Shared bathroom',
  'Rés-do-chão': 'Ground floor',
  '{{floor}}.º andar': 'Floor {{floor}}',
  // features/rooms/publish/components/DetailsStep.tsx
  'Detalhes do quarto': 'Room details',
  'Ajude os estudantes a perceber se o quarto serve para eles.':
    'Help students see if the room is right for them.',
  'O quarto é mobilado?': 'Is the room furnished?',
  'Tem casa de banho privativa?': 'Does it have a private bathroom?',
  'Andar (0 = rés-do-chão)': 'Floor (0 = ground floor)',
  'Descreva o quarto, a casa e a zona (mínimo 50 caracteres)…':
    'Describe the room, the home and the area (at least 50 characters)…',
  '{{length}} caracteres · mínimo 50': '{{length}} characters · minimum 50',
  // features/rooms/publish/components/InfoStep.tsx
  Individual: 'Single',
  'Um quarto para uma pessoa': 'A room for one person',
  Duplo: 'Double',
  'Um quarto para duas pessoas': 'A room for two people',
  'Espaço independente': 'Self-contained space',
  'Apartamento de um quarto': 'One-bedroom flat',
  'Informação do anúncio': 'Listing information',
  'Estes dados aparecem nos cartões e na pesquisa.':
    'This information appears on cards and in searches.',
  'Título do anúncio': 'Listing title',
  'ex: Quarto mobilado perto da universidade': 'e.g. Furnished room near the university',
  'Tipo de quarto': 'Type of room',
  'Preço por mês (€)': 'Price per month (€)',
  'ex: 350': 'e.g. 350',
  'Despesas incluídas no preço?': 'Are bills included in the price?',
  'Sim, incluídas': 'Yes, included',
  'Não, à parte': 'No, separate',
  'Disponível a partir de': 'Available from',
  // features/rooms/publish/components/LocationStep.tsx
  Localização: 'Location',
  'Indique a cidade e a zona. A morada exata nunca é mostrada.':
    'Enter the city and area. The exact address is never shown.',
  'Zona / freguesia': 'Area / parish',
  'ex: Areeiro': 'e.g. Areeiro',
  'A obter localização…': 'Getting location…',
  'Usar a minha localização': 'Use my location',
  'Localização adicionada com precisão de ~100 m. A morada exata nunca é mostrada.':
    'Location added, accurate to ~100 m. The exact address is never shown.',
  'Sem localização do dispositivo, o anúncio fica marcado no centro da cidade.':
    "Without the device's location, the listing is placed in the city centre.",
  // features/rooms/publish/components/PhotoGrid.tsx
  Capa: 'Cover',
  'Definir como capa': 'Set as cover',
  'Foto de capa': 'Cover photo',
  'Adicionar fotos': 'Add photos',
  Adicionar: 'Add',
  'Adicionar fotos do quarto': 'Add photos of the room',
  // features/rooms/publish/components/PhotosStep.tsx
  'Fotos do quarto': 'Room photos',
  'Adicione entre 3 e 8 fotos. A primeira é a capa do anúncio.':
    "Add between 3 and 8 photos. The first one is the listing's cover.",
  '{{length}} de 8 fotos': '{{length}} of 8 photos',
  'Mínimo 3': 'Minimum 3',
  // features/rooms/publish/components/ReviewStep.tsx
  'Sem proibições nem condições': 'No restrictions or conditions',
  'Rever anúncio': 'Review listing',
  'É assim que o seu quarto vai aparecer nos cartões.':
    'This is how your room will look on the cards.',
  Fotos: 'Photos',
  '{{length}} fotos · a primeira é a capa': '{{length}} photos · the first is the cover',
  Informação: 'Information',
  'Localização aproximada (~100 m)': 'Approximate location (~100 m)',
  Detalhes: 'Details',
  // features/rooms/publish/components/RulesField.tsx
  'Escreva outra proibição': 'Write another restriction',
  'Escrever outra proibição': 'Write another restriction',
  'Adicionar proibição': 'Add restriction',
  'Já escreveu {{MAX_CUSTOM_RULES}} proibições. Toque numa para a tirar.':
    "You've written {{MAX_CUSTOM_RULES}} restrictions. Tap one to remove it.",
  'Pode escolher várias. Se faltar alguma, escreva-a e toque em +.':
    'You can choose several. If one is missing, write it and tap +.',
  // features/rooms/publish/schemas.ts
  'Adicione pelo menos 3 fotos': 'Add at least 3 photos',
  'Pode adicionar no máximo 8 fotos': 'You can add up to 8 photos',
  // features/rooms/rules.ts
  'Não fumar': 'No smoking',
  'Pode fumar': 'Smoking allowed',
  'Sem animais': 'No pets',
  'Aceita animais': 'Pets allowed',
  'Sem visitas': 'No visitors',
  'Aceita visitas': 'Visitors allowed',
  'Aceita casais': 'Couples welcome',
  'Sem festas': 'No parties',
  'Sem barulho após as 22h': 'No noise after 10 pm',
  'Limpar os espaços comuns': 'Clean the shared areas',
  // features/rooms/schemas.ts
  'Mínimo 10 caracteres': 'Minimum 10 characters',
  'Máximo 120 caracteres': 'Maximum 120 characters',
  'Escreva pelo menos 50 caracteres': 'Write at least 50 characters',
  'Máximo 2000 caracteres': 'Maximum 2000 characters',
  'Indique a zona': 'Enter the area',
  'Mínimo 0': 'Minimum 0',
  'Máximo 50': 'Maximum 50',
  // features/rooms/search/components/RecentSearches.tsx
  'Pesquisas recentes': 'Recent searches',
  Limpar: 'Clear',
  // features/rooms/search/components/SearchFiltersSheet.tsx
  'Mais recentes': 'Newest',
  'Preço ↑': 'Price ↑',
  'Preço ↓': 'Price ↓',
  'Ver quartos': 'See rooms',
  'Ver {{countText}}': 'See {{countText}}',
  'Fechar filtros': 'Close filters',
  Filtros: 'Filters',
  'Preço (€/mês)': 'Price (€/month)',
  Mínimo: 'Minimum',
  'ex: 250': 'e.g. 250',
  Máximo: 'Maximum',
  'ex: 600': 'e.g. 600',
  Comodidades: 'Amenities',
  'Qualquer data': 'Any date',
  'Ordenar por': 'Sort by',
  // features/rooms/search/schemas.ts
  'O preço não pode ser negativo.': "The price can't be negative.",
  'O preço máximo é 10 000 €.': 'The maximum price is €10,000.',
  'O preço máximo deve ser igual ou superior ao mínimo.':
    'The maximum price must be equal to or higher than the minimum.',
  // features/rooms/useDeviceLocation.ts
  'Localização indisponível': 'Location unavailable',
  'Não foi possível obter a sua localização. Confirme que os Serviços de localização estão ativos e tente de novo.':
    "Couldn't get your location. Check that Location Services are on and try again.",
  // features/safety/api.ts
  'Não foi possível identificar o email da conta': "Couldn't identify the account's email",
  // features/safety/components/DeleteAccountDialog.tsx
  APAGAR: 'DELETE',
  'Palavra-passe incorreta. Tente de novo.': 'Incorrect password. Try again.',
  'Não foi possível apagar a conta': "Couldn't delete the account",
  'A apagar conta…': 'Deleting account…',
  'Isto pode demorar alguns segundos. Não feche a app.':
    "This may take a few seconds. Don't close the app.",
  'Conta apagada': 'Account deleted',
  'Esta ação é permanente. Vai apagar os seus favoritos, bloqueios, quartos e dados de conta, sem possibilidade de recuperação.':
    "This is permanent. It deletes your saved rooms, blocked users, listings and account data, and they can't be recovered.",
  'Escreva "{{CONFIRM_TEXT}}" para confirmar': 'Type "{{CONFIRM_TEXT}}" to confirm',
  'Confirme a sua identidade': "Confirm it's you",
  'Por segurança, precisamos de saber que é mesmo você antes de apagar a conta.':
    "For security, we need to know it's really you before deleting the account.",
  'Confirmar e apagar conta': 'Confirm and delete account',
  'Confirmar com Apple': 'Confirm with Apple',
  'Não foi possível identificar o método de início de sessão. Termine a sessão e entre novamente para apagar a conta.':
    "Couldn't identify how you log in. Log out and log in again to delete your account.",
  // features/safety/components/LegalScreen.tsx
  'A abrir no navegador...': 'Opening in the browser...',
  'Se o navegador não abrir automaticamente, toque no botão abaixo.':
    "If the browser doesn't open automatically, tap the button below.",
  'Abrir no navegador': 'Open in browser',
  // features/safety/components/ReportDialog.tsx
  'Denúncia enviada': 'Report sent',
  'Não foi possível enviar a denúncia': "Couldn't send the report",
  'Enviar denúncia': 'Send report',
  'Descreva o problema (opcional)': 'Describe the problem (optional)',
  // features/safety/schemas.ts
  'Anúncio falso': 'Fake listing',
  'Fraude ou pedido de pagamento suspeito': 'Fraud or suspicious payment request',
  'Conteúdo impróprio': 'Inappropriate content',
  Assédio: 'Harassment',
  Outro: 'Other',
  // features/users/hooks.ts
  'Não autenticado': 'Not logged in',
  // features/users/components/CompanyHint.tsx
  'A procurar a empresa…': 'Looking up the company…',
  'Não encontrámos esta empresa no registo do IVA. Confirme o número; pode continuar.':
    "We couldn't find this company in the VAT register. Check the number; you can continue.",
  'Usar este nome': 'Use this name',

  // features/users/schemas.ts
  'O texto não pode ter mais de 300 caracteres': "The text can't have more than 300 characters",
  'Indique a universidade': 'Enter your university',
  'Indique o curso': 'Enter your course',
  'Indique o NIF': 'Enter the tax number (NIF)',
  'NIF inválido': 'Invalid tax number (NIF)',
  // lib/errors.ts
  'Sem ligação à internet. Tente de novo quando estiver online.':
    "No internet connection. Try again when you're online.",
  'Verifique a sua internet e tente de novo.': 'Check your internet connection and try again.',
  'Operação cancelada.': 'Operation cancelled.',
  'Não tem permissão para fazer esta ação.': "You don't have permission to do this.",
  'Este conteúdo já não existe.': 'This content no longer exists.',
  'Não foi possível concluir. Tente de novo.': "Couldn't complete. Try again.",
  'Demasiados pedidos. Tente de novo mais tarde.': 'Too many requests. Try again later.',
  // lib/format-time.ts
  Ontem: 'Yesterday',
  // lib/storage.ts
  'Não tem permissão para enviar esta imagem (máx. 5 MB, só fotos).':
    "You don't have permission to upload this image (max. 5 MB, photos only).",
  'Não foi possível ler a imagem escolhida.': "Couldn't read the chosen image.",
  'O envio da imagem demorou demasiado tempo. Verifique a ligação e tente de novo.':
    'The image took too long to upload. Check your connection and try again.',

  // Textos guardados ou vindos do servidor, traduzidos ao mostrar
  'Confirme primeiro o seu email.': 'Confirm your email first.',
  'Este estudante não tem interesse neste quarto.': "This student isn't interested in this room.",
  'Já é um match. Fale com o senhorio na conversa.':
    "It's already a match. Talk to the landlord in the conversation.",
  'Só estudantes podem mostrar interesse num quarto.': 'Only students can show interest in a room.',
  'Não é possível contactar este senhorio.': "You can't contact this landlord.",
  'Este quarto não é seu.': "This room isn't yours.",
  'Este estudante já não está disponível.': 'This student is no longer available.',
  'Não é possível contactar este estudante.': "You can't contact this student.",
  'Estas datas já estão reservadas. Pode enviar uma proposta para outra data.':
    'These dates are already booked. You can send a request for another date.',
  '🎉 É um match! Há interesse dos dois lados. Combinem os detalhes por aqui; a proposta de reserva envia-se na página do quarto.':
    "🎉 It's a match! You're both interested. Agree on the details here; send the booking request from the room's page.",
  'Pedido inválido.': 'Invalid request.',
  'Inicie sessão para continuar.': 'Log in to continue.',
  // app/profile/edit.tsx (hobbies)
  'Servem para ver o que tem em comum com quem vive nas casas.':
    'They show what you have in common with the people living in each home.',
  // app/publish/index.tsx (moradores)
  // match
  'Ainda não tem matches': 'No matches yet',
  'Abra um quarto, veja quem vive na casa e toque em "Tenho interesse". Se o senhorio também tiver, é um match.':
    'Open a room, see who lives there and tap "I\'m interested". If the landlord is interested too, it\'s a match.',
  'Estudantes interessados': 'Interested students',
  'Ainda não há estudantes interessados': 'No interested students yet',
  'Encontre a casa certa para si': 'Find the right home for you',
  'Quartos em que mostrou interesse e matches.': "Rooms you're interested in and matches.",
  'Escolha os seus hobbies e veja o que tem em comum com quem já vive em cada casa.':
    'Choose your hobbies and see what you have in common with the people already living in each home.',
  'Escolher hobbies': 'Choose hobbies',
  // features/hobbies
  Música: 'Music',
  Desporto: 'Sports',
  Futebol: 'Football',
  Ginásio: 'Gym',
  Corrida: 'Running',
  Caminhadas: 'Hiking',
  Cozinhar: 'Cooking',
  Leitura: 'Reading',
  'Filmes e séries': 'Films and series',
  Videojogos: 'Video games',
  'Jogos de tabuleiro': 'Board games',
  Viagens: 'Travel',
  Fotografia: 'Photography',
  Arte: 'Art',
  Dança: 'Dancing',
  Animais: 'Animals',
  Hobbies: 'Hobbies',
  'Escreva outro hobby': 'Write another hobby',
  'Adicionar hobby': 'Add hobby',
  'Já escolheu {{MAX_HOBBIES}} hobbies. Toque num para o tirar.':
    "You've chosen {{MAX_HOBBIES}} hobbies. Tap one to remove it.",
  'Pode escolher até {{MAX_HOBBIES}}.': 'You can choose up to {{MAX_HOBBIES}}.',
  // features/rooms: quem vive na casa
  'Não escreva contactos': "Don't include contact details",
  Género: 'Gender',
  Idade: 'Age',
  'ex: 22': 'e.g. 22',
  Ocupação: 'Occupation',
  'Esta pessoa autorizou mostrar estes dados': 'This person agreed to share these details',
  Mulher: 'Woman',
  Homem: 'Man',
  'Outro género': 'Other gender',
  'Trabalhador-estudante': 'Working student',
  Trabalha: 'Working',
  Reformado: 'Retired',
  '{{age}} anos': '{{age}} years old',
  '1 pessoa vive aqui': '1 person lives here',
  '{{count}} pessoas vivem aqui': '{{count}} people live here',
  'Só maiores de 18 anos': 'Only people aged 18 or over',
  'Preencha pelo menos um campo': 'Fill in at least one field',
  'Confirme que a pessoa autorizou': 'Confirm that this person agreed',
  'Quem vive nesta casa': 'Who lives here',
  // features/location: onde o estudante está
  'Nacionalidade (opcional)': 'Nationality (optional)',
  'Onde estás atualmente?': 'Where are you right now?',
  'Os senhorios veem a cidade e o país no teu perfil. Podes mudar quando quiseres.':
    'Landlords see the city and country on your profile. You can change them at any time.',
  'País onde está': 'Current country',
  'Escolher país': 'Choose country',
  'Cidade onde está': 'Current city',
  'Ative em Definições › Privacidade e segurança › Serviços de localização e tente de novo. Também pode preencher à mão.':
    'Turn it on in Settings › Privacy & Security › Location Services and try again. You can also fill it in yourself.',
  'Ative a localização para a Agyliza nas Definições, ou preencha à mão.':
    'Allow location for Agyliza in Settings, or fill it in yourself.',
  'Tente de novo junto a uma janela ou preencha à mão.':
    'Try again near a window, or fill it in yourself.',
  'Indique o país': 'Enter the country',
  'Pesquisar país': 'Search countries',
  'Os seus dados foram apagados.': 'Your data has been deleted.',
  'Apagar a sua conta?': 'Delete your account?',
  '{{name}} vai receber a data: {{visitAt}}.': '{{name}} will get the date: {{visitAt}}.',
  'Quando é a visita?': 'When is the viewing?',
  'Se depois da visita ficar com o quarto, marque-o como arrendado em "Aceites".':
    'If they take the room after the viewing, mark it as rented under "Accepted".',
  'Pode ter sido cancelada pelo estudante.': 'The student may have cancelled it.',
  'Se o senhorio aceitar, recebe uma notificação com o dia da visita.':
    "If the landlord accepts, you'll get a notification with the viewing date.",
  'Obrigado. A nossa equipa vai analisar.': 'Thank you. Our team will look into it.',
  'O que se passa?': "What's wrong?",
  'Mais opções': 'More options',
  'O senhorio não o volta a convidar para este quarto.':
    "The landlord won't invite you to this room again.",
  Menu: 'Menu',
  // Colegas de casa e residentes
  'A minha casa': 'My home',
  'Só para contas de estudante': 'Student accounts only',
  Confirmado: 'Confirmed',
  'O teu perfil anónimo já aparece no anúncio.': 'Your anonymous profile is now on the listing.',
  'Pedido recusado': 'Request declined',
  'Recusar o pedido?': 'Decline the request?',
  'O senhorio não te volta a pedir para esta casa.':
    "The landlord won't ask you again for this home.",
  'Já não vives aqui?': 'No longer living here?',
  'O teu perfil sai logo do anúncio.': 'Your profile is removed from the listing right away.',
  'Sair da casa': 'Leave this home',
  'Saíste da casa': 'You left this home',
  'Não foi possível sair': "Couldn't leave",
  'Vives nesta casa?': 'Do you live here?',
  '{{name}} indicou que vives aqui. Confirma se está certo.':
    "{{name}} says you live here. Confirm if that's right.",
  'O senhorio': 'The landlord',
  'Confirmar e mostrar no anúncio': 'Confirm and show on listing',
  'Editar dados': 'Edit details',
  'Já não vivo aqui': 'I no longer live here',
  'Ainda não estás em nenhuma casa.': "You're not in any home yet.",
  'Quando um senhorio te indicar como residente, o pedido aparece aqui.':
    'When a landlord adds you as a resident, the request appears here.',
  'Sugestão guardada': 'Suggestion saved',
  'Residente guardado': 'Resident saved',
  'Sugerir dados': 'Suggest details',
  'Perfil anónimo': 'Anonymous profile',
  'Só preenche o que esta pessoa ainda não tem no perfil, e só depois de ela confirmar.':
    'It only fills in what this person is missing, and only once they confirm.',
  'Não escreva nomes nem contactos. Preencha só o que souber.':
    "Don't enter names or contacts. Only fill in what you know.",
  'Quem vive na casa': 'Who lives in the home',
  'Este residente já não está aqui': 'This resident is no longer here',
  'Pode ter confirmado, recusado ou saído entretanto.':
    'They may have confirmed, declined or left in the meantime.',
  'Por confirmar pelo residente': "Awaiting resident's confirmation",
  'Remover residente?': 'Remove resident?',
  'O perfil sai logo do anúncio.': 'The profile is removed from the listing right away.',
  'Residente removido': 'Resident removed',
  '1 residente no anúncio': '1 resident on the listing',
  '{{count}} residentes no anúncio': '{{count}} residents on the listing',
  'No anúncio os perfis são anónimos. Os nomes só os vê aqui.':
    'Profiles are anonymous on the listing. Only you see the names, here.',
  'Adicionar residente': 'Add resident',
  'Informações por confirmar pelo residente. Ainda não aparecem no anúncio.':
    "Details awaiting the resident's confirmation. Not on the listing yet.",
  'Só aparece no anúncio depois de esta pessoa confirmar na app.':
    'Only appears on the listing once this person confirms in the app.',
  'Ainda não indicou quem vive na casa.': "You haven't added who lives in the home yet.",
  'Pode associar um estudante com conta ou criar um perfil manualmente.':
    'You can add a student with an account or create a profile yourself.',
  '{{name}} recusou aparecer nesta casa.': '{{name}} declined to appear in this home.',
  'Pedido enviado': 'Request sent',
  '{{name}} aparece no anúncio quando confirmar.':
    '{{name}} will appear on the listing once they confirm.',
  'Não foi possível adicionar': "Couldn't add",
  'Tem conta na Agyliza?': 'Do they have an Agyliza account?',
  'Procure o estudante pelo nome. Ele recebe um pedido para confirmar.':
    "Search for the student by name. They'll get a request to confirm.",
  'Não tem conta: criar perfil': 'No account: create a profile',
  'ex: João Pedro': 'e.g. João Pedro',
  'Nome do estudante': "Student's name",
  'Nenhum estudante com esse nome.': 'No student with that name.',
  'Adicionar à casa': 'Add to the home',
  'Perfil de colega de casa': 'Housemate profile',
  'Perfil guardado': 'Profile saved',
  'Sobre ti': 'About you',
  'Se viveres numa casa da Agyliza, é isto que o anúncio mostra, sem o teu nome.':
    'If you live in an Agyliza home, this is what the listing shows, without your name.',
  'Colegas de casa': 'Housemates',
  'Preferes viver numa casa muito organizada?': 'Do you prefer living in a very tidy home?',
  'Sim, tudo no lugar': 'Yes, everything in its place',
  'Mais ou menos': 'Somewhat',
  'Não me preocupa': "I don't mind",
  'Organização da casa': 'Tidiness',
  'Com que frequência gostas de limpar as zonas comuns?':
    'How often do you like to clean shared areas?',
  'Várias vezes por semana': 'Several times a week',
  'Uma vez por semana': 'Once a week',
  'Só quando é preciso': 'Only when needed',
  'Limpeza das zonas comuns': 'Cleaning shared areas',
  'Como vês a divisão das tarefas?': 'How should chores be shared?',
  'Escala fixa': 'A fixed rota',
  'Combinamos entre todos': 'We agree as we go',
  'Cada um limpa o que usa': 'Everyone cleans what they use',
  'Divisão das tarefas': 'Sharing chores',
  'Acordas cedo ou dormes tarde?': 'Early riser or night owl?',
  'Acordo cedo': 'I wake up early',
  'Depende dos dias': 'Depends on the day',
  'Durmo tarde': 'I go to bed late',
  'Horas de dormir': 'Sleep schedule',
  'Costumas estudar ou trabalhar à noite?': 'Do you usually study or work at night?',
  Raramente: 'Rarely',
  'Às vezes': 'Sometimes',
  'Quase sempre': 'Almost always',
  'Estudar ou trabalhar à noite': 'Studying or working at night',
  'Tens horários regulares ou variáveis?': 'Is your schedule regular or variable?',
  Regulares: 'Regular',
  'Um pouco dos dois': 'A bit of both',
  Variáveis: 'Variable',
  'Regularidade dos horários': 'Regular schedule',
  'Preferes uma casa sossegada ou com muita interação?':
    'Do you prefer a quiet or a sociable home?',
  Sossegada: 'Quiet',
  'Um equilíbrio': 'A balance',
  'Muita interação': 'Very sociable',
  'Ambiente em casa': 'Home atmosphere',
  'Gostas de conviver com os colegas de casa?': 'Do you like spending time with housemates?',
  'Prefiro o meu espaço': 'I prefer my own space',
  'De vez em quando': 'Now and then',
  'Sim, muito': 'Yes, a lot',
  'Convívio com os colegas': 'Time with housemates',
  'Costumas receber visitas?': 'Do you often have visitors?',
  'Muitas vezes': 'Often',
  'Visitas em casa': 'Visitors',
  'Limpeza e organização': 'Cleaning and tidiness',
  'Rotina e horários': 'Routine and schedule',
  'Convivência e ambiente': 'Living together',
  'Hábitos parecidos': 'Similar habits',
  'Pode exigir adaptação': 'May take some adjusting',
  'Responder ao questionário': 'Answer the questions',
  'É uma indicação, não uma garantia. Conversa com o senhorio e visita a casa.':
    'This is a guide, not a guarantee. Talk to the landlord and visit the home.',
  'perfis anónimos': 'anonymous profiles',
  'Ver todos ({{count}})': 'See all ({{count}})',
  'Gerir residentes': 'Manage residents',
  'Adicionar residentes': 'Add residents',
  'Estudante de {{course}}': '{{course}} student',
  Residente: 'Resident',
  Profissão: 'Profession',
  'Curso ou área de formação': 'Course or field of study',
  'ex: Enfermeira': 'e.g. Nurse',
  'ex: Economia': 'e.g. Economics',
  'Este quarto já não existe.': 'This room no longer exists.',
  'Esta pessoa já vive nesta casa.': 'This person already lives in this home.',
  'Esta pessoa recusou aparecer nesta casa.': 'This person declined to appear in this home.',
  'Já chegou ao limite de residentes nesta casa.':
    "You've reached the resident limit for this home.",
  'Este pedido já não existe.': 'This request no longer exists.',
  'Não pode alterar este residente.': "You can't change this resident.",

  // match por residente
  'O anúncio mostra só este perfil, sem nome, foto nem contacto. Quem procura quarto vê em que temas combina contigo, nunca as tuas respostas.':
    'The listing shows only this profile, with no name, photo or contact. People looking for a room see which topics you match on, never your answers.',
  'Residentes por adicionar': 'Residents not added',
  'O quarto está publicado. Tente de novo em "Quem vive na casa": {{names}}.':
    'Your room is live. Try again in "Who lives here": {{names}}.',
  'Hábitos (opcional)': 'Habits (optional)',
  'Responda como esta pessoa responderia. As respostas não aparecem no anúncio.':
    "Answer as this person would. The answers don't appear on the listing.",
  'O perfil fica visível no anúncio. Dos hábitos, cada estudante só vê em que temas combina com esta pessoa.':
    'The profile is visible on the listing. For habits, each student only sees which topics they match on.',
  'Casa com 1 quarto': 'Home with 1 bedroom',
  'O anúncio só mostra residentes com 2 quartos ou mais. Mude o número em "Editar".':
    'The listing only shows residents for homes with 2 or more bedrooms. Change the number in "Edit".',
  'Ninguém vê as tuas respostas, só em que temas combinas com cada pessoa.':
    'Nobody sees your answers, only which topics you match on with each person.',
  'Recebe o pedido para confirmar quando publicar o quarto.':
    'They get a request to confirm when you publish the room.',
  'Não foi possível comparar os hábitos agora.': "Couldn't compare habits right now.",
  'Ainda não sabemos os hábitos desta pessoa.': "We don't know this person's habits yet.",
  'Nada em comum, nem diferenças importantes.': 'Nothing in common, and no major differences.',
  'És tu.': 'This is you.',
  'Match contigo': 'Your match',
  'Em comum': 'In common',
  'Mostre quem já lá vive: os estudantes veem se combinam com cada pessoa.':
    'Show who already lives there: students see how they match with each person.',
  'Responde a 9 perguntas sobre limpeza, horários e convívio para veres o match com cada pessoa.':
    'Answer 9 questions about cleaning, schedules and socialising to see your match with each person.',
  'Interesse no quarto': 'Interest in this room',
  'Quem já vive na casa': 'Who already lives there',
  '1 pessoa': '1 person',
  '{{count}} pessoas': '{{count}} people',
  'Opcional. No anúncio os perfis são anónimos e cada estudante vê o match com cada pessoa.':
    'Optional. Profiles are anonymous on the listing and each student sees their match with each person.',
  '6 ou mais': '6 or more',
  'Quantos quartos tem a casa?': 'How many bedrooms does the home have?',
  'Com 2 ou mais, pode mostrar no anúncio quem já lá vive.':
    'With 2 or more, you can show who already lives there.',
  'Indique quantos quartos tem a casa': 'Enter how many bedrooms the home has',
  'Casa com 6 ou mais quartos': 'Home with 6 or more bedrooms',
  'Casa com {{count}} quartos': 'Home with {{count}} bedrooms',
  'Estuda o mesmo que tu': 'Studies the same as you',
  'Também estuda': 'Also a student',

  // features/analytics
  'Ajuda-nos a melhorar a app?': 'Help us improve the app?',
  'Com o Google Analytics, medimos os ecrãs que usa e o que falha. Sem publicidade. Pode mudar no menu.':
    'With Google Analytics, we measure the screens you use and what fails. No ads. Change it in the menu.',
  'Não aceitar': "Don't accept",
  'Privacidade e dados': 'Privacy and data',
  'O que medimos na app': 'What we measure in the app',
  'A escolha é sua e a app funciona da mesma forma se não aceitar.':
    "It's your choice, and the app works the same if you don't accept.",
  'Ajudar a melhorar a app': 'Help improve the app',
  'Estatísticas de utilização com o Google Analytics': 'Usage statistics with Google Analytics',
  'Se aceitar, medimos': 'If you accept, we measure',
  'Os ecrãs que abre, ações como publicar um quarto ou enviar uma proposta, os erros que aparecem, o tipo de conta e dados técnicos, como o modelo do telemóvel e o país.':
    'The screens you open, actions such as publishing a room or sending a request, errors that appear, your account type and technical data, such as phone model and country.',
  'Nunca medimos': 'We never measure',
  'O que escreve nas mensagens, o seu nome, email ou telefone, os seus hábitos, nem o que faz noutras aplicações. Não usamos estes dados para publicidade.':
    "What you write in messages, your name, email or phone, your habits, or what you do in other apps. We don't use this data for advertising.",

  // lib/contact
  'Não escreva contactos: combinem tudo no chat':
    "Don't include contact details: arrange everything in the chat",
  'Combinem tudo no chat da app: fica registado e protege os dois.':
    "Arrange everything in the app chat: it's on record and protects you both.",
  'Não escreva contactos: os estudantes falam consigo no chat':
    "Don't include contact details: students message you in the chat",
  'Por segurança, combine tudo aqui no chat e não partilhe contactos nem pagamentos.':
    "To stay safe, arrange everything here in the chat and don't share contact or payment details.",
};
