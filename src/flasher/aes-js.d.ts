declare module 'aes-js' {
  class ECB {
    constructor(key: Uint8Array);
    encrypt(data: Uint8Array): Uint8Array;
    decrypt(data: Uint8Array): Uint8Array;
  }
  const aesjs: { ModeOfOperation: { ecb: typeof ECB } };
  export default aesjs;
}
