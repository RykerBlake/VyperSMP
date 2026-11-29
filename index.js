const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  ChannelType,
  SlashCommandBuilder,
  REST,
  Routes
} = require('discord.js');

const config = require('./config');

// Token leído desde la variable de entorno TOKEN (configurada en tu hosting)
const TOKEN = process.env.TOKEN;

if (!TOKEN) {
  console.error('❌ ERROR: No se encontró la variable de entorno TOKEN.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers // Necesario para bienvenidas y despedidas
  ]
});

// Almacenamiento en memoria para sorteos activos
const sorteosActivos = new Map();

// Evita que errores no controlados cierren el proceso de golpe
process.on('unhandledRejection', err => {
  console.error('⚠️ Promesa rechazada sin manejar:', err);
});

process.on('uncaughtException', err => {
  console.error('⚠️ Excepción no capturada:', err);
});

// Función auxiliar para reemplazar variables en textos
function formatearTexto(texto, member) {
  return texto
    .replace(/{user}/g, member.user.username)
    .replace(/{mention}/g, `<@${member.id}>`)
    .replace(/{server}/g, member.guild.name)
    .replace(/{count}/g, member.guild.memberCount.toString());
}

// ==========================================
// 1. DEFINICIÓN DE COMANDOS SLASH (/)
// ==========================================
const comandos = [
  // Comando /anuncio
  new SlashCommandBuilder()
    .setName('anuncio')
    .setDescription('Publica un anuncio embed totalmente personalizado')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addChannelOption(opt =>
      opt.setName('canal').setDescription('Canal donde enviar el anuncio').addChannelTypes(ChannelType.GuildText).setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName('titulo').setDescription('Título del anuncio').setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName('mensaje').setDescription('Contenido del anuncio (usa \\n para saltos de línea)').setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName('color').setDescription('Color HEX opcional (ej: #7C3AED)').setRequired(false)
    )
    .addStringOption(opt =>
      opt.setName('imagen').setDescription('URL de imagen grande opcional').setRequired(false)
    )
    .addStringOption(opt =>
      opt.setName('mencion').setDescription('Mención opcional antes del embed').addChoices(
        { name: 'Ninguna', value: 'none' },
        { name: '@everyone', value: '@everyone' },
        { name: '@here', value: '@here' }
      ).setRequired(false)
    ),

  // Comando /ticket-panel
  new SlashCommandBuilder()
    .setName('ticket-panel')
    .setDescription('Envía el panel interactivo para abrir tickets')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(opt =>
      opt.setName('canal').setDescription('Canal donde poner el panel (por defecto este)').addChannelTypes(ChannelType.GuildText).setRequired(false)
    ),

  // Comando /sorteo
  new SlashCommandBuilder()
    .setName('sorteo')
    .setDescription('Inicia un sorteo personalizado con botón de participación')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
    .addStringOption(opt =>
      opt.setName('premio').setDescription('¿Qué se va a sortear? (ej: Rango Nebula 30 días)').setRequired(true)
    )
    .addIntegerOption(opt =>
      opt.setName('minutos').setDescription('Duración del sorteo en minutos').setMinValue(1).setMaxValue(10080).setRequired(true)
    )
    .addIntegerOption(opt =>
      opt.setName('ganadores').setDescription('Cantidad de ganadores').setMinValue(1).setMaxValue(20).setRequired(true)
    )
    .addChannelOption(opt =>
      opt.setName('canal').setDescription('Canal donde publicar el sorteo').addChannelTypes(ChannelType.GuildText).setRequired(false)
    )
    .addStringOption(opt =>
      opt.setName('descripcion').setDescription('Requisitos o detalles extra del sorteo').setRequired(false)
    ),

  // Comando /test-bienvenida
  new SlashCommandBuilder()
    .setName('test-bienvenida')
    .setDescription('Prueba cómo se ve el mensaje de bienvenida o despedida')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(opt =>
      opt.setName('tipo').setDescription('Elige qué evento simular').addChoices(
        { name: 'Bienvenida', value: 'welcome' },
        { name: 'Despedida', value: 'leave' }
      ).setRequired(true)
    )
].map(cmd => cmd.toJSON());

// ==========================================
// 2. INICIO Y REGISTRO DE COMANDOS
// ==========================================
client.once('ready', async () => {
  console.log(`✅ ${config.bot.nombre} conectado como ${client.user.tag}`);

  const rest = new REST({ version: '10' }).setToken(TOKEN);
  try {
    console.log('🔄 Registrando comandos slash (/)...');
    await rest.put(Routes.applicationCommands(client.user.id), { body: comandos });
    console.log('✅ Comandos slash registrados correctamente.');
  } catch (error) {
    console.error('❌ Error al registrar comandos:', error);
  }
});

// ==========================================
// 3. EVENTOS DE BIENVENIDA Y DESPEDIDA
// ==========================================
async function enviarBienvenida(member) {
  if (!config.bienvenida.activado) return;
  const canal = member.guild.channels.cache.get(config.bienvenida.canalId);
  if (!canal) return;

  if (config.bienvenida.rolAutomaticoId) {
    const rol = member.guild.roles.cache.get(config.bienvenida.rolAutomaticoId);
    if (rol) await member.roles.add(rol).catch(() => {});
  }

  const embed = new EmbedBuilder()
    .setColor(config.bot.colorPrincipal)
    .setTitle(formatearTexto(config.bienvenida.titulo, member))
    .setDescription(formatearTexto(config.bienvenida.descripcion, member))
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
    .setFooter({ text: config.bot.footerTexto, iconURL: config.bot.logoUrl || null })
    .setTimestamp();

  if (config.bienvenida.imagenBanner) {
    embed.setImage(config.bienvenida.imagenBanner);
  }

  await canal.send({ content: `<@${member.id}>`, embeds: [embed] });
}

async function enviarDespedida(member) {
  if (!config.despedida.activado) return;
  const canal = member.guild.channels.cache.get(config.despedida.canalId);
  if (!canal) return;

  const embed = new EmbedBuilder()
    .setColor(config.bot.colorError)
    .setTitle(formatearTexto(config.despedida.titulo, member))
    .setDescription(formatearTexto(config.despedida.descripcion, member))
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
    .setFooter({ text: config.bot.footerTexto, iconURL: config.bot.logoUrl || null })
    .setTimestamp();

  await canal.send({ embeds: [embed] });
}

client.on('guildMemberAdd', member => enviarBienvenida(member));
client.on('guildMemberRemove', member => enviarDespedida(member));

// ==========================================
// 4. MANEJO DE COMANDOS Y BOTONES
// ==========================================
client.on('interactionCreate', async interaction => {
  // --- COMANDOS SLASH ---
  if (interaction.isChatInputCommand()) {
    const { commandName } = interaction;

    // 1. /anuncio
    if (commandName === 'anuncio') {
      const canal = interaction.options.getChannel('canal');
      const titulo = interaction.options.getString('titulo');
      const mensaje = interaction.options.getString('mensaje').replace(/\\n/g, '\n');
      const color = interaction.options.getString('color') || config.bot.colorPrincipal;
      const imagen = interaction.options.getString('imagen');
      const mencion = interaction.options.getString('mencion');

      const embed = new EmbedBuilder()
        .setTitle(titulo)
        .setDescription(mensaje)
        .setColor(/^#[0-9A-F]{6}$/i.test(color) ? color : config.bot.colorPrincipal)
        .setFooter({ text: `${config.bot.footerTexto} • Por ${interaction.user.username}`, iconURL: config.bot.logoUrl || null })
        .setTimestamp();

      if (imagen && imagen.startsWith('http')) {
        embed.setImage(imagen);
      }

      await canal.send({
        content: mencion && mencion !== 'none' ? mencion : null,
        embeds: [embed]
      });

      return interaction.reply({ content: `✅ Anuncio enviado correctamente a ${canal}.`, ephemeral: true });
    }

    // 2. /ticket-panel
    if (commandName === 'ticket-panel') {
      const canalDestino = interaction.options.getChannel('canal') || interaction.channel;

      const embed = new EmbedBuilder()
        .setColor(config.bot.colorPrincipal)
        .setTitle(config.tickets.panelTitulo)
        .setDescription(config.tickets.panelDescripcion)
        .setFooter({ text: config.bot.footerTexto, iconURL: config.bot.logoUrl || null });

      const boton = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('crear_ticket')
          .setLabel(config.tickets.botonTexto)
          .setEmoji(config.tickets.botonEmoji)
          .setStyle(ButtonStyle.Primary)
      );

      await canalDestino.send({ embeds: [embed], components: [boton] });
      return interaction.reply({ content: `✅ Panel de tickets publicado en ${canalDestino}.`, ephemeral: true });
    }

    // 3. /sorteo
    if (commandName === 'sorteo') {
      const premio = interaction.options.getString('premio');
      const minutos = interaction.options.getInteger('minutos');
      const ganadoresCount = interaction.options.getInteger('ganadores');
      const canalDestino = interaction.options.getChannel('canal') || interaction.channel;
      const descripcionExtra = interaction.options.getString('descripcion') || '¡Toca el botón de abajo para participar!';

      const finTimestamp = Math.floor((Date.now() + minutos * 60 * 1000) / 1000);

      const embed = new EmbedBuilder()
        .setColor(config.bot.colorSorteo)
        .setTitle(`🎉 SORTEO: ${premio}`)
        .setDescription(
          `${descripcionExtra}\n\n` +
          `🏆 **Ganadores:** ${ganadoresCount}\n` +
          `⏰ **Termina:** <t:${finTimestamp}:R> (<t:${finTimestamp}:f>)\n` +
          `👤 **Organizado por:** ${interaction.user}\n` +
          `🎟️ **Participantes:** 0`
        )
        .setFooter({ text: config.bot.footerTexto, iconURL: config.bot.logoUrl || null })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('participar_sorteo')
          .setLabel('Participar (0)')
          .setEmoji('🎉')
          .setStyle(ButtonStyle.Success)
      );

      const mensajeSorteo = await canalDestino.send({ embeds: [embed], components: [row] });

      const participantes = new Set();
      sorteosActivos.set(mensajeSorteo.id, {
        premio,
        ganadoresCount,
        participantes,
        organizador: interaction.user.id,
        descripcionExtra,
        finTimestamp
      });

      await interaction.reply({ content: `✅ Sorteo iniciado en ${canalDestino}.`, ephemeral: true });

      setTimeout(async () => {
        const datos = sorteosActivos.get(mensajeSorteo.id);
        if (!datos) return;
        sorteosActivos.delete(mensajeSorteo.id);

        const lista = Array.from(datos.participantes);
        const botonDesactivado = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('sorteo_finalizado')
            .setLabel(`Sorteo Finalizado (${lista.length})`)
            .setEmoji('🔒')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true)
        );

        if (lista.length === 0) {
          const embedSinGanadores = EmbedBuilder.from(embed)
            .setColor(config.bot.colorError)
            .setDescription(`El sorteo ha terminado, pero nadie participó.\n\n🏆 **Ganadores:** Ninguno`);
          await mensajeSorteo.edit({ embeds: [embedSinGanadores], components: [botonDesactivado] }).catch(() => {});
          return;
        }

        const mezclados = lista.sort(() => Math.random() - 0.5);
        const ganadores = mezclados.slice(0, Math.min(datos.ganadoresCount, lista.length));
        const mencionesGanadores = ganadores.map(id => `<@${id}>`).join(', ');

        const embedFinal = EmbedBuilder.from(embed)
          .setColor(config.bot.colorExito)
          .setDescription(
            `${datos.descripcionExtra}\n\n` +
            `🏆 **Ganador(es):** ${mencionesGanadores}\n` +
            `🎟️ **Total participantes:** ${lista.length}`
          );

        await mensajeSorteo.edit({ embeds: [embedFinal], components: [botonDesactivado] }).catch(() => {});
        await canalDestino.send(`🎊 ¡Felicidades ${mencionesGanadores}! Ganaron **${datos.premio}** en el sorteo de **${config.bot.nombre}**.`);
      }, minutos * 60 * 1000);
    }

    // 4. /test-bienvenida
    if (commandName === 'test-bienvenida') {
      const tipo = interaction.options.getString('tipo');
      if (tipo === 'welcome') {
        await enviarBienvenida(interaction.member);
        return interaction.reply({ content: '✅ Prueba de bienvenida enviada al canal configurado.', ephemeral: true });
      } else {
        await enviarDespedida(interaction.member);
        return interaction.reply({ content: '✅ Prueba de despedida enviada al canal configurado.', ephemeral: true });
      }
    }
  }

  // --- INTERACCIONES DE BOTONES ---
  if (interaction.isButton()) {
    // A) Crear Ticket
    if (interaction.customId === 'crear_ticket') {
      const nombreCanal = `ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
      const existente = interaction.guild.channels.cache.find(c => c.name === nombreCanal);

      if (existente) {
        return interaction.reply({ content: `⚠️ Ya tienes un ticket abierto: ${existente}`, ephemeral: true });
      }

      await interaction.deferReply({ ephemeral: true });

      const permisos = [
        { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] }
      ];

      if (config.tickets.rolStaffId && interaction.guild.roles.cache.has(config.tickets.rolStaffId)) {
        permisos.push({
          id: config.tickets.rolStaffId,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageMessages]
        });
      }

      const canalTicket = await interaction.guild.channels.create({
        name: nombreCanal,
        type: ChannelType.GuildText,
        parent: config.tickets.categoriaId || null,
        permissionOverwrites: permisos
      });

      const textoTicket = config.tickets.mensajeBienvenidaTicket
        .replace(/{mention}/g, `<@${interaction.user.id}>`)
        .replace(/{staffRole}/g, config.tickets.rolStaffId);

      const embedTicket = new EmbedBuilder()
        .setColor(config.bot.colorPrincipal)
        .setTitle(`🎫 Ticket de ${interaction.user.username}`)
        .setDescription(textoTicket)
        .setFooter({ text: config.bot.footerTexto })
        .setTimestamp();

      const botonesTicket = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('reclamar_ticket')
          .setLabel('Reclamar (Staff)')
          .setEmoji('🙋')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('cerrar_ticket')
          .setLabel('Cerrar Ticket')
          .setEmoji('🔒')
          .setStyle(ButtonStyle.Danger)
      );

      await canalTicket.send({
        content: `<@${interaction.user.id}> ${config.tickets.rolStaffId ? `<@&${config.tickets.rolStaffId}>` : ''}`,
        embeds: [embedTicket],
        components: [botonesTicket]
      });

      return interaction.editReply({ content: `✅ Tu ticket ha sido creado: ${canalTicket}` });
    }

    // B) Reclamar Ticket
    if (interaction.customId === 'reclamar_ticket') {
      if (config.tickets.rolStaffId && !interaction.member.roles.cache.has(config.tickets.rolStaffId) && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ content: '❌ Solo el equipo de Staff puede reclamar tickets.', ephemeral: true });
      }
      return interaction.reply({ content: `✅ Este ticket ahora está siendo atendido por ${interaction.user}.` });
    }

    // C) Cerrar Ticket
    if (interaction.customId === 'cerrar_ticket') {
      await interaction.reply({ content: '🔒 Cerrando ticket en 5 segundos...' });

      if (config.tickets.canalLogsId) {
        const canalLogs = interaction.guild.channels.cache.get(config.tickets.canalLogsId);
        if (canalLogs) {
          const logEmbed = new EmbedBuilder()
            .setColor(config.bot.colorError)
            .setTitle('📁 Ticket Cerrado')
            .setDescription(`**Canal:** ${interaction.channel.name}\n**Cerrado por:** ${interaction.user.tag}`)
            .setTimestamp();
          await canalLogs.send({ embeds: [logEmbed] }).catch(() => {});
        }
      }

      setTimeout(() => {
        interaction.channel.delete().catch(() => {});
      }, 5000);
    }

    // D) Participar en Sorteo
    if (interaction.customId === 'participar_sorteo') {
      const datos = sorteosActivos.get(interaction.message.id);
      if (!datos) {
        return interaction.reply({ content: '⚠️ Este sorteo ya finalizó o el bot se reinició.', ephemeral: true });
      }

      if (datos.participantes.has(interaction.user.id)) {
        datos.participantes.delete(interaction.user.id);
        await interaction.reply({ content: '❌ Saliste del sorteo.', ephemeral: true });
      } else {
        datos.participantes.add(interaction.user.id);
        await interaction.reply({ content: '🎉 ¡Ya estás participando en el sorteo!', ephemeral: true });
      }

      const embedActualizado = EmbedBuilder.from(interaction.message.embeds[0]).setDescription(
        `${datos.descripcionExtra}\n\n` +
        `🏆 **Ganadores:** ${datos.ganadoresCount}\n` +
        `⏰ **Termina:** <t:${datos.finTimestamp}:R> (<t:${datos.finTimestamp}:f>)\n` +
        `👤 **Organizado por:** <@${datos.organizador}>\n` +
        `🎟️ **Participantes:** ${datos.participantes.size}`
      );

      const botonActualizado = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('participar_sorteo')
          .setLabel(`Participar (${datos.participantes.size})`)
          .setEmoji('🎉')
          .setStyle(ButtonStyle.Success)
      );

      await interaction.message.edit({ embeds: [embedActualizado], components: [botonActualizado] }).catch(() => {});
    }
  }
});

client.login(TOKEN);
                                                 
