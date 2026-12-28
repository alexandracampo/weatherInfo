import { useWeatherContext } from "../context/WeatherContext";

const AEMET_API_URL = "https://opendata.aemet.es/opendata/api";
let aemetMunicipalityCatalogPromise;

export const parseAemetJson = (buffer, contentType = "") => {
    const charset = contentType.match(/charset\s*=\s*["']?([^;"'\s]+)/i)?.[1];
    const normalizedCharset = charset?.toLowerCase().replace(/[_-]/g, "");
    const charsets = Array.from(new Set([
        "utf-8",
        ...(charset && normalizedCharset !== "utf8" ? [charset] : []),
        "windows-1252"
    ]));
    let lastError;

    for (const encoding of charsets) {
        try {
            const text = new TextDecoder(encoding, { fatal: true }).decode(buffer);
            return JSON.parse(text);
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError;
};

export const mapAemetMunicipalities = (municipalities, provinceCode) => {
    if (!Array.isArray(municipalities)) {
        throw new Error("El catálogo de municipios de AEMET no tiene un formato válido");
    }

    return municipalities
        .map((municipality) => {
            const ineCode = String(municipality.id || "").replace(/^id/, "");
            const municipalityName = municipality.nombre || municipality.NOMBRE;

            if (!/^\d{5}$/.test(ineCode) || !ineCode.startsWith(provinceCode) || !municipalityName) {
                return null;
            }

            return {
                id: ineCode.slice(2),
                municipalityName
            };
        })
        .filter(Boolean)
        .sort((first, second) => first.municipalityName.localeCompare(second.municipalityName, "es"));
};

const getAemetMunicipalityCatalog = (fetchAemetData) => {
    if (!aemetMunicipalityCatalogPromise) {
        aemetMunicipalityCatalogPromise = fetchAemetData("maestro/municipios")
            .then((data) => {
                if (!Array.isArray(data)) {
                    throw new Error("El catálogo de municipios de AEMET no tiene un formato válido");
                }
                return data;
            })
            .catch((error) => {
                aemetMunicipalityCatalogPromise = undefined;
                throw error;
            });
    }

    return aemetMunicipalityCatalogPromise;
};

export const useWeatherData = () => {
    const {
        setMunicipalities,
        setWeatherDataNow,
        setIsLoading,
        setWeatherDataDay1,
        setWeatherDataDay2,
        setErrorGettingWeather,
        setMunicipalityError
    } = useWeatherContext();
    const AEMET_API_KEY = import.meta.env.VITE_AEMET_API_KEY;

    const fetchAemetData = async (endpoint) => {
        if (!AEMET_API_KEY) {
            throw new Error("Falta configurar la clave de acceso de AEMET");
        }

        const response = await fetch(
            `${AEMET_API_URL}/${endpoint}?api_key=${encodeURIComponent(AEMET_API_KEY)}`
        );
        if (!response.ok) {
            throw new Error(`AEMET respondió con el estado ${response.status}`);
        }

        const metadata = await response.json();
        if (!metadata.datos) {
            throw new Error(metadata.descripcion || "AEMET no proporcionó una URL para los datos");
        }

        const dataResponse = await fetch(metadata.datos);
        if (!dataResponse.ok) {
            throw new Error(`No se pudieron descargar los datos de AEMET (${dataResponse.status})`);
        }

        const data = await dataResponse.arrayBuffer();
        return parseAemetJson(data, dataResponse.headers.get("content-type") || "");
    };

    const getDataMunicipality = async (codProv) => {
        try {
            setIsLoading(true);
            setMunicipalities([]);
            setMunicipalityError("");

            const data = await getAemetMunicipalityCatalog(fetchAemetData);
            setMunicipalities(mapAemetMunicipalities(data, codProv));
        } catch (err) {
            console.error("Error obteniendo municipios:", err);
            setMunicipalityError("No se pudieron cargar los municipios desde AEMET. Inténtalo de nuevo.");
        } finally {
            setIsLoading(false);
        }
    };

    const getMunicipalityWeather = async (ineCode) => {
        try {
            setErrorGettingWeather(false);
            const prediction = await fetchAemetData(
                `prediccion/especifica/municipio/horaria/${ineCode}`
            );
            const days = prediction?.[0]?.prediccion?.dia;

            if (!Array.isArray(days) || !days[0]) {
                throw new Error("AEMET no devolvió una predicción válida para el municipio");
            }

            setWeatherDataNow(days[0]);
            setWeatherDataDay1(days[1] || {});
            setWeatherDataDay2(days[2] || {});
        } catch (error) {
            console.error("Error obteniendo la predicción horaria:", error);
            setErrorGettingWeather(true);
        }
    };

    return { getMunicipalityWeather, getDataMunicipality };
};

