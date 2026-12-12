import { FormControl, FormGroup } from '@angular/forms';

import { camposIguales, correoValido, edadMinima, nombrePersona, passwordSegura, sinSoloEspacios } from './validadores';

describe('validadores', () => {
  describe('passwordSegura', () => {
    const errores = (valor: string | null) => passwordSegura()(new FormControl(valor));

    it('acepta una contraseña que cumple todas las reglas', () => {
      expect(errores('DemoForo2026!')).toBeNull();
    });

    it('deja el campo vacío a la validación "required"', () => {
      expect(errores('')).toBeNull();
      expect(errores(null)).toBeNull();
    });

    const casos: [string, string][] = [
      ['Ab1!', 'minimo'],
      ['Abcdefghij1234567890!', 'maximo'],
      ['demoforo2026!', 'mayuscula'],
      ['DEMOFORO2026!', 'minuscula'],
      ['DemoForoForo!', 'numero'],
      ['DemoForo2026', 'especial'],
      ['Demo Foro2026!', 'espacios'],
    ];
    casos.forEach(([valor, regla]) =>
      it(`rechaza "${valor}" por la regla ${regla}`, () => {
        expect(errores(valor)).toEqual({ passwordDebil: [regla] });
      }),
    );
  });

  it('camposIguales detecta cuando la confirmación no coincide', () => {
    const grupo = (a: string, b: string) => new FormGroup({ a: new FormControl(a), b: new FormControl(b) });
    expect(camposIguales('a', 'b')(grupo('uno', 'dos'))).toEqual({ noCoinciden: true });
    expect(camposIguales('a', 'b')(grupo('uno', 'uno'))).toBeNull();
    expect(camposIguales('a', 'b')(grupo('uno', ''))).toBeNull();
    expect(camposIguales('x', 'y')(grupo('uno', 'dos'))).toBeNull();
  });

  it('sinSoloEspacios rechaza textos en blanco', () => {
    expect(sinSoloEspacios()(new FormControl('   '))).toEqual({ soloEspacios: true });
    expect(sinSoloEspacios()(new FormControl(' hola '))).toBeNull();
    expect(sinSoloEspacios()(new FormControl(null))).toBeNull();
  });

  it('nombrePersona acepta tildes y rechaza números', () => {
    expect(nombrePersona()(new FormControl("María O'Higgins-Núñez"))).toBeNull();
    expect(nombrePersona()(new FormControl('Ana123'))).toEqual({ nombreInvalido: true });
    expect(nombrePersona()(new FormControl(null))).toBeNull();
  });

  it('correoValido exige dominio y extensión', () => {
    expect(correoValido()(new FormControl('ana@foro.test'))).toBeNull();
    expect(correoValido()(new FormControl('ana@foro'))).toEqual({ correoInvalido: true });
    expect(correoValido()(new FormControl(null))).toBeNull();
  });

  describe('edadMinima', () => {
    const errores = (valor: string | null) => edadMinima(13)(new FormControl(valor));
    const haceAnios = (anios: number) => `${new Date().getFullYear() - anios}-01-01`;

    it('acepta a quien supera la edad y rechaza a quien no', () => {
      expect(errores(haceAnios(20))).toBeNull();
      expect(errores(haceAnios(10))).toEqual({ edadMinima: { requerida: 13 } });
    });

    it('rechaza fechas futuras o inválidas', () => {
      expect(errores(haceAnios(-2))).toEqual({ fechaInvalida: true });
      expect(errores('no-es-fecha')).toEqual({ fechaInvalida: true });
      expect(errores(null)).toBeNull();
    });
  });
});
