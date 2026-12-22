/**
 * =====================================================
 *  CONFIGURAÇÃO CENTRAL — edite aqui todas as
 *  informações pessoais e de contato do profissional.
 * =====================================================
 */
const CONFIG = {

    /* ── Identidade do profissional ───────────────── */
    name: "[SEU NOME COMPLETO]",
    title: "Professor de Educação Física",
    cref: "[NÚMERO DO CREF]",
    degree: "Educação Física - [INSTITUIÇÃO]",
    experienceYears: "[X]",
    specializations: [
        "Personal Training",
        "Levantamento de Peso Olímpico (LPO)",
        "Strength & Conditioning"
    ],

    /* ── Contato ───────────────────────────────────── */
    // Coloque apenas os dígitos: código do país + DDD + número
    // Exemplo: "5511999999999" para (11) 99999-9999 no Brasil
    whatsappNumber: "5500000000000",

    // Mensagem pré-preenchida no WhatsApp
    whatsappMessage: "Olá! Conheci seu site e gostaria de saber mais sobre as aulas de Personal Training e LPO.",

    instagramUrl: "https://www.instagram.com/seuperfil",
    instagramHandle: "@seuperfil",

    email: "contato@exemplo.com",

    location: "[Cidade / Academia / Bairro]",

    schedule: "Segunda a Sexta: [horários] | Sábado: [horários]",

    /* ── Galeria ───────────────────────────────────── */
    gallery: [
        { src: "assets/personal-training.jpg",     alt: "Treinamento de força",         category: "personal" },
        { src: "assets/lpo-training.jpg",           alt: "Levantamento de peso olímpico",category: "lpo" },
        { src: "assets/strength-conditioning.jpg",  alt: "Strength & Conditioning",      category: "conditioning" },
        { src: "assets/snatch.jpg",                 alt: "Arranco — Snatch",              category: "lpo" },
        { src: "assets/clean-jerk.jpg",             alt: "Arremesso — Clean & Jerk",     category: "lpo" },
        { src: "assets/hero-bg.jpg",                alt: "Treino de alta intensidade",    category: "personal" },
        { src: "assets/about-trainer.jpg",          alt: "Personal Training session",     category: "personal" },
        { src: "assets/snatch.jpg",                 alt: "Técnica olímpica",              category: "lpo" },
        { src: "assets/strength-conditioning.jpg",  alt: "Condicionamento físico",        category: "conditioning" }
    ],

    /* ── Depoimentos ──────────────────────────────── */
    // Deixe o array vazio [] para exibir a seção neutra
    // { name, text, photo (opcional) }
    testimonials: [
        {
            name: "[Nome do Aluno]",
            text: "[Depoimento do aluno sobre a experiência com o treinamento. Preencha com depoimentos reais de seus alunos.]",
            photo: ""
        },
        {
            name: "[Nome do Aluno]",
            text: "[Depoimento do aluno sobre sua evolução no LPO e Personal Training. Substitua por depoimentos reais.]",
            photo: ""
        },
        {
            name: "[Nome do Aluno]",
            text: "[Depoimento sobre o desenvolvimento técnico e os resultados obtidos. Use apenas depoimentos autorizados.]",
            photo: ""
        }
    ],

    /* ── Imagens de seções ─────────────────────────── */
    // Fotos locais ficam em public/assets/
    // Para trocar a foto do profissional: substitua assets/michel-brito.jpg
    images: {
        hero:                 "assets/hero-bg.jpg",
        heroPortrait:         "assets/michel-brito.jpg",
        about:                "assets/michel-brito.jpg",
        personalTraining:     "assets/personal-training.jpg",
        lpoTraining:          "assets/lpo-training.jpg",
        strengthConditioning: "assets/strength-conditioning.jpg",
        snatch:               "assets/snatch.jpg",
        cleanJerk:            "assets/clean-jerk.jpg"
    }
};
