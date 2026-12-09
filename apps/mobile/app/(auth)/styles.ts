import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#f4f7f9',
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  formulario: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#ffffff',
    padding: 28,
    borderRadius: 16,

    // Sombra
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },

  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#245b78',
    textAlign: 'center',
    marginBottom: 30,
  },

  campo: {
    width: '100%',
    marginBottom: 18,
  },

  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#245b78',
    marginBottom: 8,
  },

  input: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: '#cbd5dc',
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#ffffff',
  },

  botaoCadastro: {
    width: '100%',
    height: 50,
    backgroundColor: '#245b78',
    borderRadius: 8,

    justifyContent: 'center',
    alignItems: 'center',

    marginTop: 12,
  },

  textoBotao: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  inputErro: {
    borderColor: '#dc2626',
    backgroundColor: '#fff5f5',
    borderWidth: 1.5,
  },

  mensagemErro: {
    color: '#dc2626',
    fontSize: 13,
    marginTop: 6,
  },

});