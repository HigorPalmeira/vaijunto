import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { styles } from "./styles";
import { useState } from "react";
import { supabase } from "@/utils/supabase";

export default function Cadastro() {

    const [carregando, setCarregando] = useState<boolean>(false);
    const [nome, setNome] = useState("");
    const [telefone, setTelefone] = useState("");
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [confirmarSenha, setConfirmarSenha] = useState("");
    const [senhasDiferentes, setSenhasDiferentes] = useState<boolean>(false);

    function handleChangeNome(nome: string) {
        setNome(nome);
    }

    function handleChangeTelefone(telefone: string) {
        setTelefone(telefone);
    }

    function handleChangeEmail(email: string) {
        setEmail(email);
    }

    function handleChangeSenha(senha: string) {
        setSenha(senha);
    }

    function handleChangeConfirmarSenha(confirmarSenha: string) {
        setConfirmarSenha(confirmarSenha);

        setSenhasDiferentes(confirmarSenha !== senha);
    }

    function handleClean() {

        handleChangeNome("")
        handleChangeTelefone("")
        handleChangeEmail("")
        handleChangeSenha("")
        handleChangeConfirmarSenha("")

    }

    async function handleCadastrar() {

        try {

            setCarregando(true)

            const { data, error } = await supabase.auth.signUp({
                email: email.trim(),
                password: senha,

                options: {
                    data: {
                        display_name: nome.trim(),
                        phone: telefone.trim()
                    }
                }
            })

            if (error) {
                throw error;
            }

            if (!data.session) {
                Alert.alert(
                    'Cadastro realizado!',
                    'Verifique seu e-mail para confirmar sua conta.'
                )
            } else {
                Alert.alert(
                    'Cadastro realizado!',
                    'Sua conta foi criada com sucesso.'
                )
            }

            handleClean()

        } catch (error) {

            const mensagem = error instanceof Error
                ? error.message
                : 'Não foi possível realizar o cadastro.'

            Alert.alert('Erro no cadastro', mensagem);

        } finally {
            setCarregando(false)
        }

    }

    return (

        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >

                <View style={styles.formulario}>

                    <Text style={styles.titulo}>Criar Conta</Text>

                    <View style={styles.campo}>

                        <Text style={styles.label}>Nome</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Digite seu nome"
                            placeholderTextColor="#888"
                            onChangeText={handleChangeNome}
                            value={nome}
                        />

                    </View>

                    <View style={styles.campo}>

                        <Text style={styles.label}>Telefone</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="(00) 00000-0000"
                            placeholderTextColor="#888"
                            keyboardType="phone-pad"
                            onChangeText={handleChangeTelefone}
                            value={telefone}
                        />

                    </View>

                    <View style={styles.campo}>

                        <Text style={styles.label}>Email</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Digite seu email"
                            placeholderTextColor="#888"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            onChangeText={handleChangeEmail}
                            value={email}
                        />

                    </View>

                    <View style={styles.campo}>

                        <Text style={styles.label}>Senha</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Digite sua senha"
                            placeholderTextColor="#888"
                            secureTextEntry
                            onChangeText={handleChangeSenha}
                            value={senha}
                        />

                    </View>

                    <View style={styles.campo}>

                        <Text style={styles.label}>Confirmar senha</Text>

                        <TextInput
                            style={[
                                styles.input,
                                senhasDiferentes && styles.inputErro
                            ]}
                            placeholder="Repita sua senha"
                            placeholderTextColor="#888"
                            secureTextEntry
                            onChangeText={handleChangeConfirmarSenha}
                            value={confirmarSenha}
                        />

                        {
                            senhasDiferentes && (
                                <Text style={styles.mensagemErro}>
                                    As senhas não coincidem.
                                </Text>
                            )
                        }

                    </View>

                    <Pressable 
                        style={styles.botaoCadastro} 
                        onPress={handleCadastrar}
                        disabled={carregando}
                    >

                        <Text style={styles.textoBotao}>Cadastrar</Text>

                    </Pressable>

                </View>

            </ScrollView>

        </KeyboardAvoidingView>


    );

}