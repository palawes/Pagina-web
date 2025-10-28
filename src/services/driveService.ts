interface UploadFileResponse {
  fileId: string;
  fileUrl: string;
}

const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest';
const SCOPES = 'https://www.googleapis.com/auth/drive.file';

declare global {
  interface Window {
    gapi: any;
    google: any;
    gapiLoaded: () => void;
    gisLoaded: () => void;
    __gapiLoaded?: boolean;
    __gisLoaded?: boolean;
    __onGapiLoadedCallback?: () => void;
    __onGisLoadedCallback?: () => void;
  }
}

let tokenClient: any;
let gapiInited = false;
let gisInited = false;

async function initializeGapiClient() {
  try {
    if (!window.gapi) {
      console.error('GAPI no está disponible');
      return;
    }

    console.log('Cargando cliente GAPI...');
    await new Promise((resolve, reject) => {
      window.gapi.load('client', {
        callback: resolve,
        onerror: reject,
        timeout: 5000,
        ontimeout: () => reject(new Error('Timeout al cargar gapi.client'))
      });
    });

    console.log('Inicializando cliente GAPI...');
    await window.gapi.client.init({
      discoveryDocs: [DISCOVERY_DOC],
    });

    gapiInited = true;
    maybeEnableButtons();
    console.log('Cliente GAPI inicializado correctamente');
  } catch (error) {
    console.error('Error al inicializar el cliente GAPI:', error);
    throw error;
  }
}

// Registrar callback para la carga del script GAPI. index.html define un stub que llama a
// `gapiLoaded()`; ese stub apunta a estas banderas y callbacks. Si el script ya llamó a
// onload antes de que se ejecute este módulo, detectamos el flag y llamamos inmediatamente.
window.__onGapiLoadedCallback = initializeGapiClient;
if (window.__gapiLoaded) {
  // el script GAPI ya cargó
  try {
    initializeGapiClient();
  } catch (e) {
    console.error(e);
  }
}

function handleGisLoad() {
  try {
    console.log('Inicializando cliente OAuth...');
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: () => {}, // Será reemplazado antes de solicitar el token
      hint: '@inslaferreria.cat',
      hosted_domain: 'inslaferreria.cat',
      error_callback: (err: Error) => {
        console.error('Error en OAuth:', err);
      }
    });
    gisInited = true;
    maybeEnableButtons();
  } catch (error) {
    console.error('Error al inicializar el cliente OAuth:', error);
  }
}

window.__onGisLoadedCallback = handleGisLoad;
if (window.__gisLoaded) {
  try {
    handleGisLoad();
  } catch (e) {
    console.error(e);
  }
}

async function maybeEnableButtons() {
  if (gapiInited && gisInited) {
    // Inicialización completada
    console.log('Google Drive API inicializada');
    
    try {
      // Intentar obtener un token primero
      console.log('Solicitando token inicial...');
      await new Promise<void>((resolve, reject) => {
        if (!tokenClient) {
          reject(new Error('Token client no inicializado'));
          return;
        }

        tokenClient.callback = (resp: any) => {
          if (resp.error) {
            console.log('Usuario rechazó el acceso o no está autenticado todavía');
            resolve(); // No es un error fatal
            return;
          }
          if (resp.access_token) {
            if (window.gapi?.client?.setToken) {
              window.gapi.client.setToken({ access_token: resp.access_token });
            }
            resolve();
          } else {
            reject(new Error('No se recibió access_token'));
          }
        };

        // Intentar silenciosamente primero
        tokenClient.requestAccessToken({ prompt: 'none' });
      });

      // Verificar que tenemos acceso a Drive (esto es informativo)
      if (window.gapi?.client?.drive) {
        await window.gapi.client.drive.files.list({
          pageSize: 1,
          fields: 'files(id, name)',
        }).then(() => {
          console.log('Acceso a Google Drive verificado correctamente');
        }).catch((error: any) => {
          console.log('Se requerirá autenticación para acceder a Drive:', error?.result?.error?.message || error);
        });
      } else {
        console.log('gapi.client.drive no está disponible, se usarán llamadas REST');
      }
    } catch (e) {
      console.warn('Verificación inicial de Drive falló (se solicitará auth cuando sea necesario):', e);
    }
  }
}

// Helper para obtener un access_token válido (usa tokenClient si hace falta)
async function getAccessToken(): Promise<string> {
  console.log('getAccessToken: comprobando token existente...');
  const existing = window.gapi && window.gapi.client ? window.gapi.client.getToken?.() : null;
  if (existing && existing.access_token) {
    console.log('getAccessToken: usando token existente');
    return existing.access_token;
  }

  if (!tokenClient) throw new Error('Token client no inicializado');

  return new Promise<string>((resolve, reject) => {
    try {
      console.log('getAccessToken: solicitando nuevo token...');
      tokenClient.callback = (resp: any) => {
        if (resp && resp.access_token) {
          try {
            if (window.gapi && window.gapi.client && typeof window.gapi.client.setToken === 'function') {
              window.gapi.client.setToken({ access_token: resp.access_token });
              console.log('getAccessToken: token guardado en gapi.client');
            }
          } catch (e) {
            console.warn('No fue posible setear el token en gapi.client:', e);
          }
          console.log('getAccessToken: token obtenido correctamente');
          resolve(resp.access_token);
        } else {
          console.error('getAccessToken: no se recibió access_token en la respuesta');
          reject(new Error('No se obtuvo access_token'));
        }
      };
      // Pedimos consentimiento explícito porque quizá nunca hubo token
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (err) {
      console.error('getAccessToken: error al solicitar token:', err);
      reject(err);
    }
  });
}

// Función para autenticar y obtener acceso
const authenticate = async () => {
  // Espera hasta que el tokenClient esté listo (script GIS inicializado)
  const waitForTokenClientReady = async (timeoutMs = 10000) => {
    const start = Date.now();
    while (true) {
      if (tokenClient && typeof tokenClient.requestAccessToken === 'function') return;
      if (Date.now() - start > timeoutMs) {
        throw new Error('Tiempo de espera agotado: el cliente OAuth no se inicializó. Asegúrate de que el script de Google Identity se haya cargado y que CLIENT_ID esté correcto.');
      }
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 200));
    }
  };

  await waitForTokenClientReady();

  return new Promise((resolve, reject) => {
    try {
      tokenClient.callback = (resp: any) => {
        if (resp && resp.error) {
          console.error('Error de autenticación:', resp.error);
          reject(new Error('Error durante la autenticación con Google'));
          return;
        }

        if (resp && resp.access_token) {
          // Asegurar que gapi.client tenga el token para llamadas posteriores
          try {
            if (window.gapi && window.gapi.client && typeof window.gapi.client.setToken === 'function') {
              window.gapi.client.setToken({ access_token: resp.access_token });
            }
          } catch (e) {
            console.warn('No fue posible setear el token en gapi.client:', e);
          }
          resolve(resp);
        } else {
          reject(new Error('No se recibió access_token'));
        }
      };

      const token = window.gapi && window.gapi.client ? window.gapi.client.getToken() : null;
      if (!token) {
        console.log('Solicitando nuevo token (consent)...');
        tokenClient.requestAccessToken({ prompt: 'consent' });
      } else {
        console.log('Intentando obtener token silenciosamente...');
        // Intentar obtener token sin forzar el prompt; si no funciona, el callback devolverá error
        tokenClient.requestAccessToken({ prompt: 'none' });
      }
    } catch (err) {
      console.error('Error en el proceso de autenticación:', err);
      reject(new Error('Error durante el proceso de autenticación'));
    }
  });
};

// Carpeta raíz donde se crearán las subcarpetas de PCs
const ROOT_FOLDER_ID = '1PJrCEVF36emP6VwxNye2xj9CxHLs083I';

export const uploadToDrive = async (
  file: File,
  pcId: string,
  fileName?: string,
  parentFolderId: string = ROOT_FOLDER_ID
): Promise<UploadFileResponse> => {
  try {
    await authenticate();
    
    // 1. Crear o obtener la carpeta del PC usando REST (no depender de gapi.client.drive)
    const pcFolderName = `PC_${pcId}_Incidencias`;
    let pcFolderId: string | undefined;

    try {
      const accessToken = await getAccessToken();

      // Buscar carpeta por nombre
      const q = `name='${pcFolderName.replace(/'/g, "\\'")}' and mimeType='${FOLDER_MIME_TYPE}' and trashed=false`;
      const searchRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (!searchRes.ok) {
        const txt = await searchRes.text();
        console.error('Error buscando carpeta en Drive:', txt);
        throw new Error('Falló la búsqueda de carpeta en Drive');
      }

      const searchJson = await searchRes.json();
      if (searchJson.files && searchJson.files.length > 0) {
        pcFolderId = searchJson.files[0].id as string;
      } else {
        // Crear carpeta
        const createRes = await fetch(`https://www.googleapis.com/drive/v3/files?fields=id`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: pcFolderName,
            mimeType: FOLDER_MIME_TYPE,
            parents: parentFolderId ? [parentFolderId] : undefined,
          }),
        });

        if (!createRes.ok) {
          const txt = await createRes.text();
          console.error('Error creando carpeta en Drive:', txt);
          throw new Error('No se pudo crear la carpeta');
        }

        const createJson = await createRes.json();
        pcFolderId = createJson.id as string;
      }

      if (!pcFolderId) throw new Error('No se pudo obtener/crear la carpeta en Drive');

      // 2. Subir el archivo (multipart) usando fetch
      const metadata = {
        name: fileName || `${Date.now()}_${file.name}`,
        parents: [pcFolderId],
        mimeType: file.type || 'application/octet-stream',
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      const uploadAccessToken = await getAccessToken();
      const uploadResponse = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${uploadAccessToken}` },
          body: form,
        }
      );

      if (!uploadResponse.ok) {
        const txt = await uploadResponse.text();
        console.error('Error al subir el archivo a Drive:', txt);
        throw new Error('Error al subir el archivo a Drive');
      }

      const result = await uploadResponse.json();
      if (!result.id || !result.webViewLink) {
        throw new Error('Error al obtener la información del archivo subido');
      }

      // 3. Configurar permisos para que cualquiera con el enlace pueda ver (REST)
      const permRes = await fetch(`https://www.googleapis.com/drive/v3/files/${result.id}/permissions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${uploadAccessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'reader', type: 'anyone' }),
      });

      if (!permRes.ok) {
        const txt = await permRes.text();
        console.warn('No se pudo crear permiso anyone:', txt);
        // no fatal: devolvemos el enlace igual
      }

      return {
        fileId: result.id,
        fileUrl: result.webViewLink,
      };
    } catch (error) {
      console.error('Error al gestionar la carpeta/subida en Drive:', error);
      throw new Error('Error al subir el archivo a Google Drive');
    }
  } catch (error) {
    console.error('Error en uploadToDrive:', error);
    throw new Error('Error al subir el archivo a Google Drive');
  }
};