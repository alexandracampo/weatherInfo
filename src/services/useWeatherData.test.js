import { describe, expect, it } from "vitest";
import { mapAemetMunicipalities, parseAemetJson } from "./useWeatherData";

describe("parseAemetJson", () => {
    it("decodes municipality names returned as ISO-8859-1", () => {
        const json = '{"nombre":"Abadiño-Zelaieta"}';
        const latin1Bytes = Uint8Array.from(Array.from(json, character => character.charCodeAt(0)));

        expect(parseAemetJson(latin1Bytes.buffer, "application/json; charset=ISO-8859-1")).toEqual({
            nombre: "Abadiño-Zelaieta"
        });
    });

    it("keeps UTF-8 municipality names intact", () => {
        const json = '{"nombre":"Abadiño-Zelaieta"}';
        const utf8Bytes = new TextEncoder().encode(json);

        expect(parseAemetJson(utf8Bytes.buffer)).toEqual({
            nombre: "Abadiño-Zelaieta"
        });
    });
});

describe("mapAemetMunicipalities", () => {
    it("uses AEMET's canonical municipality id instead of id_old", () => {
        const data = [
            { id: "id36057", id_old: 36560, nombre: "Vigo" },
            { id: "id36001", id_old: "36002", nombre: "A Guarda" },
            { id: "id28079", nombre: "Madrid" }
        ];

        expect(mapAemetMunicipalities(data, "36")).toEqual([
            { id: "001", municipalityName: "A Guarda" },
            { id: "057", municipalityName: "Vigo" }
        ]);
    });

    it("rejects an invalid AEMET catalogue", () => {
        expect(() => mapAemetMunicipalities(null, "28")).toThrow(
            "El catálogo de municipios de AEMET no tiene un formato válido"
        );
    });
});
