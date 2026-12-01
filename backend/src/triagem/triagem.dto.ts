import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsString,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

/** Validação de formato. As regras da escala (quantidade de itens) ficam no domínio. */
export class RespostaDeEscalaDto {
  @IsString()
  @Length(1, 10)
  escala: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(3, { each: true })
  itens: number[];
}

export class EnvioDeTriagemDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => RespostaDeEscalaDto)
  respostas: RespostaDeEscalaDto[];
}
