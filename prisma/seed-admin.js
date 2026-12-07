let prisma;

async function main() {
    const [{ PrismaClient, PapelUsuario }, bcryptModule] = await Promise.all([
        import("@prisma/client"),
        import("bcryptjs"),
    ]);

    const bcrypt = bcryptModule.default;
    prisma = new PrismaClient();

    // Antes a senha era "admin123", escrita aqui, e o upsert a regravava na
    // conta existente: rodar este script contra o banco de produção trocava
    // a senha do administrador por uma senha pública. Agora a senha vem só de
    // SEED_SENHA_INICIAL e conta que já existe não tem a senha alterada.
    const email = process.env.SEED_ADMIN_EMAIL || "admin@soares.com";
    const password = process.env.SEED_SENHA_INICIAL;
    const conhecidas = ["admin123", "123456", "12345678", "senha123", "soares123"];
    if (!password || password.length < 10 || conhecidas.includes(password.toLowerCase())) {
        throw new Error("Defina SEED_SENHA_INICIAL com pelo menos 10 caracteres (e que não seja uma senha conhecida).");
    }
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.usuario.upsert({
        where: { email },
        update: {
            papel: PapelUsuario.ADMIN,
            ativo: true,
        },
        create: {
            nome: "Administrador Master",
            email,
            senha: hashedPassword,
            papel: PapelUsuario.ADMIN,
            ativo: true,
            // a senha inicial serve para entrar uma vez e trocar
            precisaTrocarSenha: true,
        },
    });

    console.log("-----------------------------------------");
    console.log("USUARIO INICIAL CRIADO COM SUCESSO!");
    console.log(`Email: ${email}`);
    console.log("Senha: a informada em SEED_SENHA_INICIAL (troca obrigatória no primeiro acesso; conta existente mantém a senha)");
    console.log("-----------------------------------------");
}

main()
    .catch((error) => {
        console.error(error);
        process.exit(1);
    })
    .finally(async () => {
        if (prisma) {
            await prisma.$disconnect();
        }
    });
