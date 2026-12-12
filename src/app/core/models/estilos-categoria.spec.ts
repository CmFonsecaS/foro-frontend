import { estiloCategoria } from './estilos-categoria';

describe('estiloCategoria', () => {
  it('reconoce la categoría con o sin tildes y mayúsculas', () => {
    expect(estiloCategoria(' MÚSICA ')).toEqual(estiloCategoria('musica'));
    expect(estiloCategoria('Educacion').icono).toBe('bi-mortarboard');
  });

  it('asigna siempre el mismo color a una categoría nueva', () => {
    expect(estiloCategoria('Cocina')).toEqual(estiloCategoria('cocina'));
    expect(estiloCategoria('Cocina').icono).toBe('bi-chat-heart');
    expect(estiloCategoria('').color).toMatch(/^#/);
  });
});
