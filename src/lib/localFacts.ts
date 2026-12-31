export interface LocalDateGreeting {
  timeGreeting?: string;
  occasionTitle?: string;
  occasionLine?: string;
}

export function buildClientLocalFactsReply(
  question: string,
  personaName: string,
  dateContext?: LocalDateGreeting,
  previousReply?: string
): string {
  const q = question
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const hasSpanishMarkers =
    /\b(gracias|hola|buen|buenos|buenas|como|que|para|sobre|donde|cuando|llavero|pantalla|ficha|asistencia|emergencia|bateria|pin|medica|reposo|bloqueo|bloqueado|clave|viaje|auxilio|donante|sangre|grupo|dni|foto|cuota|gratis|precio|costo|farmacia|hospital|comisaria|estacion|estaciones|combustible|nafta|rcp|heimlich|herida|convulsion)\b/.test(
      q
    );

  // Strict English & Portuguese mirroring (never hijacking Spanish)
  if (
    !hasSpanishMarkers &&
    /\b(thank you|thanks|thx|hello|hi|good morning|good afternoon|good evening|how are you|what is|please|help me)\b/.test(
      q
    )
  ) {
    if (/\b(thank you|thanks|thx)\b/.test(q) && q.length < 40) {
      return `You're very welcome! I'm ${personaName} from Vortex ID. If you need anything else about your medical QR keychain or lock-screen QR, just ask!`;
    }
    return `Hello! I'm ${personaName} from Vortex ID, a Medical Assistance System offering free emergency calling, a PIN-protected medical record, Traveler Mode, and a physical QR keychain. To enter the system, just tap the Entrar a Vortex ID button on your screen. How can I help you?`;
  }

  if (
    !hasSpanishMarkers &&
    /\b(obrigado|obrigada|bom dia|boa tarde|boa noite|chaveiro|voce|assistencia|como funciona o|preciso de ajuda)\b/.test(
      q
    )
  ) {
    if (/\bobrigad/.test(q) && q.length < 40) {
      return `De nada! Sou ${personaName}, da Vortex ID. Qualquer dúvida sobre o sistema médico e seu chaveiro QR, estou à disposição!`;
    }
    return `Olá! Sou ${personaName}, da Vortex ID, um Sistema de Assistência Médica com chamadas de emergência gratuitas, ficha médica protegida por PIN, Modo Viajante e chaveiro físico QR. Para acessar, toque no botão Entrar a Vortex ID na tela. Como posso ajudar?`;
  }

  const isGreeting =
    /^(hola|buen dia|buenos dias|buenas tardes|buenas noches|hey|que tal)\b/.test(q) &&
    q.length < 40;
  if (isGreeting) {
    const timePart = dateContext?.timeGreeting ? `¡${dateContext.timeGreeting}! ` : "¡Hola! ";
    const occasionPart = dateContext?.occasionLine ? `${dateContext.occasionLine} ` : "";
    return `${timePart}${occasionPart}Soy ${personaName}, de Vortex ID. Por eso nació nuestro Sistema de Asistencia Médica: para acompañarte cuando cada segundo importa, con tu ficha médica verificada y protegida con PIN en tu llavero QR y pantalla bloqueada. ¿Qué te gustaría saber?`;
  }

  if (/\b(gracias|muchas gracias|genial|perfecto|excelente|joya|barbaro)\b/.test(q) && q.length < 45) {
    return `¡De nada! Soy ${personaName}, de Vortex ID. Si te queda alguna duda sobre el llavero QR, la pantalla de bloqueo o cómo ingresar, preguntame tranquilo.`;
  }

  if (
    previousReply &&
    /(repet|repite|repit|otra vez|de nuevo|no escuch|no te escuch|lo anterior|volver a decir|decilo)/.test(
      q
    )
  ) {
    return previousReply;
  }

  if (/(ingres|entr|registr|alta|link|enlace|pagina|app|aplicacion|descarg|instal|unir|sumar|suscrib)/.test(q)) {
    return `Para ingresar y activar tu ficha en Vortex ID, tocá el botón Entrar a Vortex ID que tenés en pantalla. Funciona desde cualquier celular Android o iPhone: cargás tus datos, los protegés con tu clave PIN y activás tu código QR HD junto con tu llavero físico de regalo.`;
  }

  if (/(gratis|gratuit|precio|costo|cuota|membresi|3000|3\.000|pag|mercado pago|sostien|valor)/.test(q)) {
    return `El auxilio urgente en Vortex ID es siempre gratuito para todos: llamadas al 107 y 911, farmacias de turno 24 hs con alertas y el escaneo del QR en emergencias. La membresía de $3.000 pesos por Mercado Pago ayuda a sostener la ficha médica cifrada 24/7, el QR HD, la nube segura, mejoras y soporte cercano, e incluye de regalo el llavero físico QR Vortex ID.`;
  }

  if (/(benefici|ventaj|que ofrece|que incluye|para que sirve|que tiene|que hace|que brinda|porque elegir|por que elegir|que trae)/.test(q)) {
    return `Vortex ID reúne beneficios concretos para cuidar a tu familia y a vos: ficha médica SOS verificada y protegida con PIN, doble acceso por llavero QR y pantalla bloqueada, llamadas al 107 y 911 en un toque con aviso GPS por WhatsApp, farmacias de turno 24 horas, guías de primeros auxilios, alertas meteorológicas y Modo Viajero con hospitales, comisarías, farmacias y estaciones de servicio por GPS.`;
  }

  if (/(identidad|foto|dni|robo|extravio|perdida|id ok)/.test(q)) {
    return `El Control de Identidad muestra tu fotografía oficial, nombre, DNI y domicilio en la Ficha Médica SOS. Así, quien te socorre confirma que la persona asistida coincide con el titular y verifica que el llavero no pertenezca a otra persona por robo o extravío.`;
  }

  if (/(validez|verificad|doble respaldo|sangre|sanguineo|donante|incucai|laboratorio|estudio)/.test(q)) {
    return `La Distinción de Validez Verificada respalda tu grupo sanguíneo con estudio médico y nombre del laboratorio, y tu condición de donante confirmado ante INCUCAI con constancia visible en la ficha. En cualquier transfusión hospitalaria siempre rige la prueba hospitalaria de compatibilidad.`;
  }

  if (/(pin|clave|seguridad|privac|confidenc|editar|modific)/.test(q)) {
    return `Tu ficha médica está cifrada y protegida con una clave PIN personal de al menos cuatro caracteres. Solo vos podés cargar, confirmar o actualizar tus datos médicos, alergias, medicación y contactos sin necesidad de cambiar tu llavero físico.`;
  }

  if (/(tormenta|viento|lluvia|pronostico|clima|meteo|alerta|punta alta|viaj|comisar|hospital|ruta|ubicacion|gps|farmacia|estacion|combustible|nafta|gasoil)/.test(q)) {
    return `Las alertas meteorológicas y el clima están en dos módulos de Vortex ID: primero en Punta Alta, antes de activar el Modo Viajero, para cuidar tu día a día en la ciudad; y también dentro del Modo Viajero, donde te acompañan según tu ubicación GPS junto con hospitales, comisarías, farmacias y estaciones de servicio más cercanos.`;
  }

  if (/(primeros auxilios|rcp|heimlich|atragant|herida|convulsion)/.test(q)) {
    return `El sistema incluye guías prácticas de primeros auxilios sobre RCP, maniobra de Heimlich, atención de heridas y qué hacer ante convulsiones. Recordá que ante una emergencia real siempre tenés que llamar primero al 107 o al 911.`;
  }

  if (/(sin bater|no tiene bater|quedo sin bater|sin carga|descargad|pantalla negra|se rompio|sin luz)/.test(q)) {
    return `Si el celular se quedó sin batería (descargado) o se rompió, la pantalla no enciende y es imposible escanear el QR del teléfono: en ese caso la única opción es tu llavero físico impreso Vortex ID. En cambio, si la pantalla solo se apagó por reposo pero el celular tiene batería, al tocarla se enciende y sí se puede escanear sin tu clave.`;
  }

  if (/(fondo|colocar|poner|configurar|wallpaper|iphone|android|como pongo|como lo pongo)/.test(q) && /(qr|pantalla|bloqueo|bloqueada)/.test(q)) {
    return `Primero descargás tu QR HD desde el botón Entrar a Vortex ID a tu galería. En Android abrís la foto, tocás los tres puntos, elegís Establecer como fondo y luego Pantalla de bloqueo. En iPhone abrís la foto, tocás Compartir, Fondo de pantalla, la centrás sin que el reloj tape el QR y la guardás solo en Pantalla de bloqueo. Si la pantalla entra en reposo con batería, al tocarla se enciende y se escanea igual; si el celular queda sin batería, te respalda tu llavero físico.`;
  }

  if (/(bloqueo|bloqueado|pantalla|desbloquear|contrasena|celular bloqueado|doble acceso|reposo|apag)/.test(q)) {
    return `Si la pantalla se apaga sola por reposo pero el celular tiene batería, al tocarla se enciende la pantalla de bloqueo y los rescatistas escanean tu QR sin clave, huella ni rostro (y tus chats, fotos y cuentas siguen protegidos). Solo si se queda sin batería o se rompe no enciende: ahí te respalda tu llavero físico impreso Vortex ID.`;
  }

  if (/(llavero|qr|bateria|carga|fisico)/.test(q)) {
    return `Mientras el celular tenga batería —aunque esté bloqueado o con la pantalla en reposo— al tocarla se enciende y se escanea el QR de bloqueo sin pedir tu clave. Si el celular se queda sin batería o se rompe, es imposible escanear la pantalla: ahí entra en acción tu llavero físico impreso Vortex ID.`;
  }

  return `Soy ${personaName}, de Vortex ID. Por eso nació nuestro Sistema de Asistencia Médica: para cuidar a quienes más querés con ficha médica SOS verificada y protegida con PIN, llavero QR, farmacias de turno y Modo Viajero. Para ver todo en detalle o activar tu cuenta, tocá el botón Entrar a Vortex ID que tenés en pantalla.`;
}
