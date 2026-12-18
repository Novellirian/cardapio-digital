/** Nome da loja em letreiro, com o "&" em serifa itálica. */
export function NomeDaLoja({ nome }: { nome: string }) {
  const partes = nome.split("&");
  return (
    <>
      {partes.map((parte, i) => (
        <span key={i}>
          {i > 0 ? (
            <span className="acento-serifa px-[0.04em] text-brasa">
              &amp;
            </span>
          ) : null}
          {parte}
        </span>
      ))}
    </>
  );
}
