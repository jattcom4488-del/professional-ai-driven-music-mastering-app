import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export type MasteringModel = {
    __kind__: "shwmjc";
    shwmjc: null;
} | {
    __kind__: "customReference";
    customReference: ExternalBlob;
} | {
    __kind__: "default";
    default: null;
};
export interface AudioMetadata {
    bpm: bigint;
    model: MasteringModel;
    duration: number;
    owner: Principal;
    file: ExternalBlob;
    lufs: number;
    chordKey: string;
    filename: string;
    pitch: string;
    danceability: number;
}
export interface backendInterface {
    deleteAudioMetadata(): Promise<void>;
    getAllAudioMetadata(): Promise<Array<AudioMetadata>>;
    getMyAudioMetadata(): Promise<AudioMetadata>;
    storeAudioMetadata(file: ExternalBlob, filename: string, bpm: bigint, pitch: string, chordKey: string, lufs: number, danceability: number, duration: number, model: MasteringModel): Promise<void>;
}
