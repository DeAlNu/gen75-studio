import { tr } from '../../i18n';

const cmdName = (cmd: number): string => `0x${cmd.toString(16).padStart(2, '0')}`;

export class ViaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class ViaTimeout extends ViaError {
  constructor(readonly cmd: number) {
    super(tr(`the device did not answer command ${cmdName(cmd)}`, `perangkat tidak merespons perintah ${cmdName(cmd)}`));
  }
}

export class ViaUnhandled extends ViaError {
  constructor(readonly cmd: number) {
    super(tr(`the firmware does not know command ${cmdName(cmd)}`, `firmware tidak mengenal perintah ${cmdName(cmd)}`));
  }
}

export class ViaBlocked extends ViaError {
  constructor(readonly cmd: number) {
    super(tr(`command ${cmdName(cmd)} is blocked by the app`, `perintah ${cmdName(cmd)} diblokir oleh aplikasi`));
  }
}

export class ViaReadOnly extends ViaError {
  constructor(readonly cmd: number) {
    super(tr(`read only mode: write command ${cmdName(cmd)} rejected`, `mode baca saja: perintah tulis ${cmdName(cmd)} ditolak`));
  }
}

export class ViaVerify extends ViaError {
  constructor(message: string) {
    super(message);
  }
}

export class ViaDisconnected extends ViaError {
  constructor(detail: string) {
    super(tr(`device disconnected: ${detail}`, `perangkat terputus: ${detail}`));
  }
}
