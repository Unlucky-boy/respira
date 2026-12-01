import { Module } from '@nestjs/common';
import { SaudeController } from './saude.controller';
import { SaudeRepository } from './saude.repository';

@Module({ controllers: [SaudeController], providers: [SaudeRepository] })
export class SaudeModule {}
