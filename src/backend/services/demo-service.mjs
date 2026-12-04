import { randomUUID, createHash } from "node:crypto";

const uid = () => randomUUID();
const hash = (value) => createHash("sha256").update(value).digest("hex");
const now = () => new Date().toISOString();

const sectors = [
  {
    name: "Recepção",
    slug: "recepcao",
    description: "Demonstração com avaliações fictícias de acolhimento e orientação na recepção.",
    questions: [
      ["Como você avalia a cordialidade no acolhimento?", "Atendimento"],
      ["As orientações sobre o atendimento foram claras?", "Recepção"],
      ["Como você avalia o tempo de espera para ser direcionado?", "Tempo de espera"],
    ],
    comments: [
      ["elogio", "Fui recebido com cordialidade e consegui entender para onde deveria ir."],
      ["reclamacao", "Esperei um bom tempo sem saber quanto faltava para ser chamado."],
      ["sugestao", "Placas indicando onde aguardar ajudariam quem chega pela primeira vez."],
      ["elogio", "A recepcionista explicou com calma quais eram os próximos passos."],
      ["reclamacao", "A fila estava confusa e precisei perguntar mais de uma vez onde entrar."],
      ["sugestao", "Seria bom informar uma previsão de espera na recepção."],
      ["elogio", "O acolhimento foi atencioso, mesmo com bastante movimento."],
      ["reclamacao", "As orientações iniciais poderiam ter sido mais claras."],
    ],
  },
  {
    name: "Triagem",
    slug: "triagem",
    description: "Demonstração com avaliações fictícias do acolhimento e fluxo de triagem.",
    questions: [
      ["Como você avalia a atenção da equipe durante a triagem?", "Triagem"],
      ["A equipe explicou com clareza a prioridade e os próximos passos?", "Atendimento"],
      ["Como você avalia o tempo até ser atendido na triagem?", "Tempo de espera"],
    ],
    comments: [
      ["elogio", "A equipe explicou o processo e me tratou com respeito."],
      ["reclamacao", "Não entendi por que algumas pessoas foram chamadas antes de mim."],
      ["sugestao", "Uma explicação breve sobre a classificação ajudaria a reduzir a ansiedade."],
      ["elogio", "A profissional ouviu o que eu tinha a dizer e foi muito atenciosa."],
      ["reclamacao", "A espera para a triagem foi longa e não recebi atualização."],
      ["sugestao", "Seria útil avisar quando a fila da triagem estiver demorando."],
      ["elogio", "Fui orientado com clareza sobre o que aconteceria depois."],
      ["reclamacao", "O espaço de espera estava cheio e faltou orientação sobre a fila."],
    ],
  },
  {
    name: "Pronto Atendimento",
    slug: "pronto-atendimento",
    description: "Demonstração com avaliações fictícias do atendimento de urgência.",
    questions: [
      ["Como você avalia a atenção da equipe durante o atendimento?", "Atendimento"],
      ["As orientações sobre os próximos passos foram claras?", "Médico"],
      ["Como você avalia a organização e a limpeza do ambiente?", "Higiene/Limpeza"],
    ],
    comments: [
      ["elogio", "A equipe foi cuidadosa e explicou o atendimento de forma simples."],
      ["reclamacao", "A demora foi maior do que eu esperava e não sabia quando seria chamado."],
      ["sugestao", "Atualizações sobre a fila ajudariam quem está aguardando."],
      ["elogio", "Recebi atenção e orientação durante todo o atendimento."],
      ["reclamacao", "Havia muito barulho na espera e foi difícil ouvir quando chamaram."],
      ["sugestao", "Mais assentos na sala de espera seriam úteis nos horários movimentados."],
      ["elogio", "O espaço estava organizado e fui tratado com respeito."],
      ["reclamacao", "As instruções de para onde ir depois do atendimento ficaram confusas."],
    ],
  },
  {
    name: "Internação",
    slug: "internacao",
    description: "Demonstração com avaliações fictícias da experiência durante a internação.",
    questions: [
      ["Como você avalia a atenção da equipe de enfermagem?", "Enfermagem"],
      ["A equipe explicou os cuidados e procedimentos com clareza?", "Atendimento"],
      ["Como você avalia o conforto e a limpeza do quarto?", "Higiene/Limpeza"],
    ],
    comments: [
      ["elogio", "A equipe de enfermagem foi atenciosa e respondeu às minhas dúvidas."],
      ["reclamacao", "Em alguns momentos, demorou para alguém responder ao chamado."],
      ["sugestao", "Uma previsão dos horários de rotina ajudaria a organizar o dia."],
      ["elogio", "Recebi explicações claras sobre os cuidados durante a internação."],
      ["reclamacao", "O quarto estava barulhento durante a noite e atrapalhou o descanso."],
      ["sugestao", "Seria bom reforçar a comunicação sobre mudanças na rotina do quarto."],
      ["elogio", "Fui tratado com respeito e a equipe manteve a família informada."],
      ["reclamacao", "As orientações de alta poderiam ter sido entregues com mais antecedência."],
    ],
  },
  {
    name: "Bloco Cirúrgico",
    slug: "bloco-cirurgico",
    description: "Demonstração com avaliações fictícias do acolhimento antes e depois do procedimento.",
    questions: [
      ["As orientações antes do procedimento foram claras?", "Atendimento"],
      ["Como você avalia o acolhimento da equipe no período pré e pós-operatório?", "Enfermagem"],
      ["Você se sentiu respeitado e seguro durante o atendimento?", "Médico"],
    ],
    comments: [
      ["elogio", "A equipe explicou cada etapa e me deixou mais tranquilo."],
      ["reclamacao", "Fiquei sem atualização para a família durante a espera."],
      ["sugestao", "Avisos sobre o andamento do processo ajudariam quem acompanha o paciente."],
      ["elogio", "Fui acolhido com respeito antes e depois do procedimento."],
      ["reclamacao", "As instruções de preparo foram passadas muito rapidamente."],
      ["sugestao", "Um resumo escrito das orientações seria útil para consultar depois."],
      ["elogio", "A equipe respondeu minhas dúvidas com paciência."],
      ["reclamacao", "A espera antes de ser encaminhado poderia ter sido melhor explicada."],
    ],
  },
  {
    name: "Saúde Mental",
    slug: "saude-mental",
    description: "Demonstração com avaliações fictícias do acolhimento e comunicação no cuidado.",
    questions: [
      ["Como você avalia o acolhimento e o respeito da equipe?", "Atendimento"],
      ["A equipe ouviu suas necessidades com atenção?", "Enfermagem"],
      ["As orientações sobre o plano de cuidado foram claras?", "Médico"],
    ],
    comments: [
      ["elogio", "Fui ouvido com atenção e me senti tratado com respeito."],
      ["reclamacao", "Gostaria de ter recebido mais informações sobre os próximos passos."],
      ["sugestao", "Um resumo das orientações ajudaria a lembrar do que foi conversado."],
      ["elogio", "A equipe conversou comigo com calma e explicou as opções de cuidado."],
      ["reclamacao", "A espera para conversar com a equipe foi maior do que eu esperava."],
      ["sugestao", "Seria bom ter mais privacidade durante as conversas."],
      ["elogio", "Senti que minhas dúvidas foram levadas a sério."],
      ["reclamacao", "As informações poderiam ter sido mais consistentes entre os atendimentos."],
    ],
  },
];

const npsScores = [10, 9, 8, 10, 7, 6, 9, 10, 5, 8, 9, 3, 10, 7, 4, 9, 8, 10, 6, 9];
const ratingScores = [5, 4, 5, 3, 4, 2, 5, 4, 3, 5, 4, 1, 5, 3, 2, 4, 5, 4, 3, 5];
const commentResponseIndices = new Set([1, 4, 6, 9, 11, 14, 16, 18]);

export async function seedDemo({ all, get, run, transaction, normalizeQuestions }) {
  await transaction(async () => {
    for (const [sectorIndex, definition] of sectors.entries()) {
      let sector = await get("SELECT * FROM sectors WHERE slug=?", definition.slug);
      const timestamp = now();
      if (sector) {
        await run(
          "UPDATE sectors SET name=?,description=?,active=1 WHERE id=?",
          definition.name,
          definition.description,
          sector.id,
        );
        sector = { ...sector, name: definition.name, description: definition.description, active: 1 };
      } else {
        sector = {
          id: uid(),
          name: definition.name,
          slug: definition.slug,
          description: definition.description,
        };
        await run(
          "INSERT INTO sectors VALUES(?,?,?,?,1,?)",
          sector.id,
          sector.name,
          sector.slug,
          sector.description,
          timestamp,
        );
      }

      const previousSurvey = await get(
        "SELECT * FROM surveys WHERE sector_id=? AND active=1",
        sector.id,
      );
      const previousQuestions = previousSurvey
        ? JSON.parse(previousSurvey.questions_json)
        : [];
      const previousRatings = previousQuestions.filter((question) => question.type !== "nps");
      const inputQuestions = definition.questions.map(([text, category], index) => ({
        id: previousRatings[index]?.id,
        text,
        type: "rating",
        category,
      }));
      inputQuestions.push({ type: "nps" });
      const questions = normalizeQuestions(inputQuestions, previousQuestions);
      const surveyId = previousSurvey?.id || uid();
      const title = `Experiência do paciente — ${definition.name}`;
      const description = `Pesquisa de demonstração com respostas fictícias para avaliar o atendimento em ${definition.name}.`;
      if (previousSurvey) {
        await run(
          "UPDATE surveys SET title=?,description=?,questions_json=?,updated_at=? WHERE id=?",
          title,
          description,
          JSON.stringify(questions),
          timestamp,
          surveyId,
        );
      } else {
        await run(
          "INSERT INTO surveys VALUES(?,?,?,?,1,?,?,?)",
          surveyId,
          sector.id,
          title,
          description,
          JSON.stringify(questions),
          timestamp,
          timestamp,
        );
      }

      const result = await get(
        "SELECT COUNT(*)::int AS count FROM responses WHERE survey_id=? AND status='submitted'",
        surveyId,
      );
      const existingResponses = Number(result?.count || 0);
      for (let responseIndex = existingResponses; responseIndex < 20; responseIndex++) {
        const id = uid();
        const attended = new Date();
        attended.setUTCDate(attended.getUTCDate() - ((19 - responseIndex) % 20));
        attended.setUTCHours([12, 14, 17, 19, 21][(responseIndex + sectorIndex) % 5], [5, 20, 35, 50][responseIndex % 4], 0, 0);
        const submittedAt = attended.toISOString();
        const attendedOn = submittedAt.slice(0, 10);
        const attendedTime = submittedAt.slice(11, 16);
        const shifts = ["Manhã", "Manhã", "Tarde", "Tarde", "Noite"];
        const shift = shifts[(responseIndex + sectorIndex) % shifts.length];
        const nps = npsScores[(responseIndex + sectorIndex * 3) % npsScores.length];
        const commentEntry = commentResponseIndices.has(responseIndex)
          ? definition.comments[(responseIndex + sectorIndex) % definition.comments.length]
          : null;
        const comment = commentEntry?.[1] || "";
        const manifestationType = commentEntry?.[0] || "outro";

        await run(
          "INSERT INTO responses(id,survey_id,sector_id,token_hash,status,questions_json,attended_on,attended_time,shift,created_at) VALUES(?,?,?,?, 'partial',?,?,?,?,?)",
          id,
          surveyId,
          sector.id,
          hash(uid()),
          JSON.stringify(questions),
          attendedOn,
          attendedTime,
          shift,
          submittedAt,
        );
        for (const [questionIndex, question] of questions.entries()) {
          const value = question.type === "nps"
            ? nps
            : ratingScores[(responseIndex + sectorIndex * 2 + questionIndex * 5) % ratingScores.length];
          await run(
            "INSERT INTO answers VALUES(?,?,?,?)",
            id,
            question.id,
            JSON.stringify(value),
            submittedAt,
          );
        }
        await run(
          "UPDATE responses SET status='submitted',submitted_at=?,nps=?,comment=?,manifestation_type=? WHERE id=?",
          submittedAt,
          nps,
          comment,
          manifestationType,
          id,
        );
        if (comment)
          await run(
            "INSERT INTO manifestations(id,response_id,created_at,updated_at) VALUES(?,?,?,?)",
            uid(),
            id,
            submittedAt,
            submittedAt,
          );
      }
    }
  });
}
