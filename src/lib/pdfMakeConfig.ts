// Importar pdfMake como módulo ES
import pdfMake from 'pdfmake/build/pdfmake';

// Importar fuentes de forma dinámica
async function setupPdfMake() {
    try {
        // Cargar las fuentes dinámicamente
        const pdfFonts = await import('pdfmake/build/vfs_fonts');

        // Logging para depuración: mostrar la forma del módulo importado
        // (no quitar en producción hasta que confirmemos que funciona)
        // eslint-disable-next-line no-console
        console.debug('pdfFonts import result:', pdfFonts);

        // Verificar que tenemos las fuentes necesarias
            const anyFonts: any = pdfFonts as any;

            // Intentar varias formas comunes en las que el paquete exporta las fuentes VFS
            let vfsCandidate: Record<string, string> | undefined = undefined;

            // 1) formato: { default: { pdfMake: { vfs: { ... } } } }
            if (anyFonts?.default?.pdfMake?.vfs) vfsCandidate = anyFonts.default.pdfMake.vfs;
            // 2) formato: { pdfMake: { vfs: { ... } } }
            else if (anyFonts?.pdfMake?.vfs) vfsCandidate = anyFonts.pdfMake.vfs;
            // 3) formato: { vfs: { ... } }
            else if (anyFonts?.vfs) vfsCandidate = anyFonts.vfs;
            // 4) formato plano: el módulo exporta directamente el mapping de nombres de fuentes -> base64
            else if (typeof anyFonts === 'object' && anyFonts !== null) {
                const keys = Object.keys(anyFonts);
                if (keys.length > 0 && keys[0].toLowerCase().endsWith('.ttf')) {
                    vfsCandidate = anyFonts as Record<string, string>;
                }
            }

            if (!vfsCandidate) {
                // eslint-disable-next-line no-console
                console.error('setupPdfMake: no se encontró vfs en pdfFonts. Estructura recibida:', pdfFonts);
                throw new Error('No se encontraron las fuentes en el formato esperado (vfs missing)');
            }

            // Configurar las fuentes en pdfMake
            (pdfMake as any).vfs = vfsCandidate;

            // eslint-disable-next-line no-console
            console.debug('setupPdfMake: asignado pdfMake.vfs con', Object.keys((pdfMake as any).vfs).slice(0,10));

            return pdfMake;
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Error al cargar las fuentes en setupPdfMake:', error);
        // Re-lanzar el error original para que la UI lo muestre/registre
        throw error;
    }
}

// Exportar la función de configuración y pdfMake
export { setupPdfMake };
export default pdfMake;

// Helper útil para debug desde la UI
export function isVfsAvailable() {
    return !!(pdfMake as any).vfs && Object.keys((pdfMake as any).vfs).length > 0;
}