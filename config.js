module.exports = {
  // Apariencia general de NebulaSMP Bot
  bot: {
    nombre: 'NebulaSMP Bot',
    colorPrincipal: '#7C3AED', // Morado Nebula
    colorExito: '#10B981',     // Verde
    colorError: '#EF4444',     // Rojo
    colorSorteo: '#F59E0B',    // Dorado
    footerTexto: 'NebulaSMP Network • Todos los derechos reservados',
    logoUrl: 'https://i.imgur.com/tu-logo-nebula.png' // Cambia por el link de tu logo o déjalo ''
  },

  // Configuración de Bienvenidas y Despedidas
  bienvenida: {
    activado: true,
    canalId: 'ID_DEL_CANAL_BIENVENIDAS',
    titulo: '¡Bienvenido/a a NebulaSMP, {user}!',
    descripcion: 'Nos alegra verte por aquí, {mention}.\n\n🌌 **IP Java & Bedrock:** `play.nebulasmp.net`\n📜 Revisa las reglas antes de comenzar.\n👥 Contigo ya somos **{count}** miembros.',
    imagenBanner: 'https://i.imgur.com/tu-banner-bienvenida.png', // Opcional: pon '' si no quieres imagen
    rolAutomaticoId: '' // Opcional: pon el ID del rol de Miembro/Jugador o déjalo vacío ''
  },

  despedida: {
    activado: true,
    canalId: 'ID_DEL_CANAL_DESPEDIDAS',
    titulo: 'Un jugador ha abandonado NebulaSMP',
    descripcion: '**{user}** ha salido del servidor. ¡Esperamos volver a verte pronto en **NebulaSMP**!\n👥 Ahora somos **{count}** miembros.'
  },

  // Configuración del Sistema de Tickets
  tickets: {
    categoriaId: 'ID_DE_CATEGORIA_TICKETS', // Categoría donde se crearán los canales
    rolStaffId: 'ID_DEL_ROL_STAFF',         // Rol que podrá ver y atender los tickets
    canalLogsId: 'ID_DEL_CANAL_LOGS',       // Canal donde se avisa cuando se cierra un ticket (opcional)
    panelTitulo: '🎫 Centro de Soporte • NebulaSMP',
    panelDescripcion: '¿Necesitas ayuda dentro del servidor, reportar a alguien o consultar sobre rangos?\n\nToca el botón de abajo para abrir un **ticket privado** con el equipo de Staff de **NebulaSMP**.',
    botonTexto: 'Abrir Ticket',
    botonEmoji: '📩',
    mensajeBienvenidaTicket: 'Hola {mention}, gracias por contactar al soporte de **NebulaSMP**.\nExplica tu consulta o problema con detalle y un miembro de <@&{staffRole}> te atenderá pronto.'
  }
};
