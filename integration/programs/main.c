// Programa da depuração em C: função, console e arquivo do computador.
#include <stdio.h>

static int Square(int value) {
    int squared = value * value;
    return squared;  // PARADA
}

int main(void) {
    int result = Square(7);
    printf("result %d\n", result);
    char line[32] = {0};
    const char* text = line;
    FILE* file = fopen("input.txt", "r");
    if (file != NULL) {
        fgets(line, sizeof line, file);
        fclose(file);
    }
    printf("read %s", text);  // PARADA
    return 0;
}
