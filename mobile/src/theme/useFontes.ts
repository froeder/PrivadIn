import { useFonts } from "expo-font";
import { Gabarito_600SemiBold } from "@expo-google-fonts/gabarito/600SemiBold";
import { Gabarito_800ExtraBold } from "@expo-google-fonts/gabarito/800ExtraBold";
import { Barlow_500Medium } from "@expo-google-fonts/barlow/500Medium";
import { Barlow_700Bold } from "@expo-google-fonts/barlow/700Bold";

/** Verdadeiro quando dá para desenhar: fontes carregadas ou, se falharem, a do sistema. */
export function useFontes(): boolean {
  const [carregadas, erro] = useFonts({
    Gabarito_600SemiBold,
    Gabarito_800ExtraBold,
    Barlow_500Medium,
    Barlow_700Bold,
  });
  return carregadas || erro !== null;
}
