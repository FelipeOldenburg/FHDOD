import { Card, PageTitle } from "../components/components";

const topics = [
  ["navegacao", "Navegação e acesso", "Use os atalhos laterais ou o menu superior para abrir as áreas. No celular, os principais atalhos ficam na barra inferior; no menu do perfil estão conta, ajuda e, quando disponíveis, escalas e dispositivos de TV. O Super Admin administra setores, usuários e configurações. O Admin de Setor edita a pesquisa do seu setor. Gestão e Visualizador consultam indicadores; Ouvidoria acompanha manifestações nos setores autorizados. As opções variam conforme o perfil."],
  ["indicadores", "NPS e satisfação", "O NPS é a porcentagem de promotores (notas 9 e 10) menos a de detratores (0 a 6); notas 7 e 8 são neutras. Varia de -100 a 100 e considera pesquisas enviadas. Satisfação é a média de todas as avaliações de 1 a 5 nas pesquisas enviadas; uma pesquisa pode ter mais de uma avaliação."],
  ["filtros", "Filtros e respostas parciais", "Escolha o setor e o período para consultar os dados autorizados. O período usa a data de envio ou, para uma pesquisa parcial, a data de início. Em Resultados, escolha o filtro Parciais e abra uma avaliação para ver os detalhes. Uma pesquisa parcial foi iniciada e não enviada; seus textos podem mudar enquanto o paciente preenche. Ela não entra nos indicadores das pesquisas enviadas."],
  ["pesquisas", "Pesquisas e pacientes", "Em Pesquisas, abra o questionário de um setor para editar perguntas, alternativas e ordem; publique para aplicar. Use Publicar alterações para aplicar. Só uma pesquisa por setor pode ficar ativa; as respostas mantêm as perguntas exibidas quando foram registradas. Compartilhe o link ou QR Code do setor. Apenas a nota de recomendação é obrigatória. O relato geral e o contato são opcionais; o mesmo relato acompanha toda a pesquisa. Respostas e comentários são salvos durante o preenchimento; o telefone é enviado somente ao concluir."],
  ["setores", "Setores", "Em Setores, o Super Admin seleciona Adicionar setor, informa os dados do setor e o e-mail do administrador e salva. O setor e a conta são criados juntos; a senha temporária é exibida uma vez. Um setor desativado bloqueia o acesso de sua conta; a pesquisa e os dados seguem vinculados ao setor."],
  ["usuarios", "Usuários e permissões", "O Super Admin administra os demais acessos em Usuários. O perfil e os setores vinculados determinam o que cada pessoa pode consultar ou alterar. A desativação bloqueia login e sessões; a redefinição de senha invalida as sessões anteriores."],
  ["ouvidoria", "Ouvidoria e retorno", "O comentário geral gera manifestação quando a pesquisa é enviada; uma resposta de texto a uma pergunta não gera manifestação por si só. Abra um registro, escolha a situação, escreva uma nota interna se necessário e salve as alterações. O comentário original não pode ser alterado. O pedido de retorno é opcional e o telefone fica disponível à Ouvidoria e ao Super Admin."],
  ["relatorios", "Relatórios e exportação", "Em Relatórios, escolha setor, período e conteúdo e selecione Exportar arquivo .xlsx. O resumo apresenta indicadores; a exportação detalhada está disponível apenas a perfis autorizados e respeita seus setores e filtros. Telefones aparecem somente para perfis com acesso a contatos."],
  ["configuracoes", "Conta e configurações", "Em Configurações, altere sua senha. O Super Admin também ajusta nome da instituição, limite de texto, tempo de retorno à tela inicial e limiar de atenção do NPS. Esse limiar de atenção é independente da classificação de detratores usada na fórmula do NPS."],
  ["escalas", "Escalas médicas", "O Super Admin pode importar escalas pelo menu de perfil. Os dados ajudam a localizar possíveis equipes de plantão conforme setor, data e horário informados. A correspondência depende das informações disponíveis."],
  ["tvs", "TV Wall", "O painel TV Wall apresenta indicadores. Para vincular uma TV, o Super Admin gera um código em Dispositivos TV Wall e o digita em /tv na tela que será vinculada; em seguida pode configurar o conteúdo apresentado."],
  ["duvidas", "Problemas comuns", "Sem dados: confira setor e período dos filtros. Pesquisa indisponível: confira se há pesquisa ativa no setor. Se uma área estiver bloqueada, procure o Super Admin. Se o salvamento de texto falhar, use Tentar salvar textos novamente; após fechar a página não há retomada da pesquisa."],
  ["acompanhamento", "Pendências e evolução", "Manifestações pendentes são as ainda não resolvidas. O gráfico de evolução mostra os seis meses até o mês final selecionado. O limite configurável de atenção pode ser diferente das notas 0 a 6 consideradas detratoras no cálculo do NPS."],
] as const;

export function HelpPage() {
  return <>
    <PageTitle title="Ajuda" description="Encontre orientações para usar a plataforma." />
    <Card className="help-guide">
      <nav aria-label="Assuntos da ajuda"><strong>Assuntos</strong><ul>{topics.map(([id, title]) => <li key={id}><a href={`#ajuda-${id}`}>{title}</a></li>)}</ul></nav>
      <div>{topics.map(([id, title, body]) => <section key={id} id={`ajuda-${id}`}><h2>{title}</h2><p>{body}</p></section>)}</div>
    </Card>
  </>;
}
